"""Reads unified diffs (git diff, GitHub .diff) and applies them to file contents."""
import re
from dataclasses import dataclass, field
from typing import List, Optional, Set, Tuple


@dataclass
class Hunk:
    old_start: int
    lines: List[Tuple[str, str]] = field(default_factory=list)  # (" " | "-" | "+", text)


@dataclass
class FileDiff:
    old_path: Optional[str]  # None when the file is new
    new_path: Optional[str]  # None when the file is deleted
    hunks: List[Hunk] = field(default_factory=list)

    @property
    def path(self) -> str:
        return self.new_path or self.old_path or ""

    @property
    def status(self) -> str:
        if self.old_path is None:
            return "added"
        if self.new_path is None:
            return "deleted"
        return "renamed" if self.old_path != self.new_path else "modified"

    def count(self, sign: str) -> int:
        return sum(1 for h in self.hunks for s, _ in h.lines if s == sign)

    def changed_old_lines(self) -> Set[int]:
        """Lines of the old file that the diff removes, or next to which it inserts."""
        changed: Set[int] = set()
        for h in self.hunks:
            line = h.old_start
            for sign, text in h.lines:
                if sign == "-":
                    changed.add(line)
                elif sign == "+" and text.strip():
                    changed.add(max(1, line - 1))
                if sign != "+":
                    line += 1
        return changed


def _clean(path: str) -> Optional[str]:
    path = path.split("\t")[0].strip().strip('"')
    return None if path == "/dev/null" else re.sub(r'^[abciw]/', '', path)


def parse_diff(text: str) -> List[FileDiff]:
    files: List[FileDiff] = []
    current: Optional[FileDiff] = None
    hunk: Optional[Hunk] = None
    old_left = new_left = 0
    for line in text.replace("\r\n", "\n").split("\n"):
        # Inside a hunk every line is content, even one that looks like a header
        if hunk is not None and (old_left > 0 or new_left > 0):
            if line.startswith("\\"):
                continue
            sign = line[0] if line and line[0] in " +-" else " "
            hunk.lines.append((sign, line[1:]))
            old_left -= sign != "+"
            new_left -= sign != "-"
            continue
        header = re.match(r'@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@', line)
        if header and current:
            old_left = int(header.group(2) or 1)
            new_left = int(header.group(4) or 1)
            # "-0,0" means the file was empty; "-5,0" means insert after line 5
            start = int(header.group(1))
            hunk = Hunk(old_start=start + 1 if old_left == 0 else start)
            current.hunks.append(hunk)
        elif line.startswith("diff --git "):
            m = re.match(r'diff --git "?a/(.+?)"? "?b/(.+?)"?$', line)
            current = FileDiff(m.group(1), m.group(2)) if m else FileDiff(None, None)
            files.append(current)
            hunk = None
        elif line.startswith("--- "):
            if current is None or current.hunks:  # plain `diff -u` without a git header
                current = FileDiff(None, None)
                files.append(current)
            current.old_path = _clean(line[4:])
        elif line.startswith("+++ ") and current:
            current.new_path = _clean(line[4:])
        elif line.startswith("new file mode") and current:
            current.old_path = None
        elif line.startswith("deleted file mode") and current:
            current.new_path = None
        elif line.startswith("rename from ") and current:
            current.old_path = line[12:]
        elif line.startswith("rename to ") and current:
            current.new_path = line[10:]
    return [f for f in files if f.path]


def apply_diff(text: str, diff: FileDiff) -> Optional[str]:
    """New content of the file, or None when the diff was made against a different version."""
    old = text.replace("\r\n", "\n").split("\n")
    out: List[str] = []
    position = 0
    for h in diff.hunks:
        start = h.old_start - 1
        if start < position:
            return None
        out += old[position:start]
        position = start
        for sign, content in h.lines:
            if sign == "+":
                out.append(content)
                continue
            if position >= len(old) or old[position].rstrip() != content.rstrip():
                return None
            if sign == " ":
                out.append(old[position])
            position += 1
    return "\n".join(out + old[position:])

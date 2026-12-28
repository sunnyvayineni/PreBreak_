import re

_JAVA_TOKENS = re.compile(
    r'"""(?:\\.|[^\\])*?"""|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])\'|/\*.*?\*/|//[^\n]*', re.S)
_JS_TOKENS = re.compile(
    r'"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'|`(?:\\.|[^`\\])*`|/\*.*?\*/|//[^\n]*', re.S)


def _blank(text: str, filler: str = " ") -> str:
    return re.sub(r"[^\n]", filler, text)


def mask_source(content: str, js: bool = False):
    """
    Returns (code, masked), both the same length as `content`.
    `code` has comments blanked; `masked` also has string contents blanked, so
    structural patterns can never match inside a comment or a string.
    """
    tokens = _JS_TOKENS if js else _JAVA_TOKENS

    def is_comment(tok: str) -> bool:
        return tok.startswith("//") or tok.startswith("/*")

    code = tokens.sub(lambda m: _blank(m.group()) if is_comment(m.group()) else m.group(), content)
    masked = tokens.sub(
        lambda m: _blank(m.group()) if is_comment(m.group())
        else m.group()[0] + _blank(m.group()[1:-1], "_") + m.group()[-1],
        content)
    return code, masked


def line_of(content: str, offset: int) -> int:
    return content.count("\n", 0, offset) + 1


def match_close(masked: str, start: int, open_ch: str, close_ch: str) -> int:
    """Offset of the bracket closing the one at `start`, or end of text."""
    depth = 0
    for i in range(start, len(masked)):
        if masked[i] == open_ch:
            depth += 1
        elif masked[i] == close_ch:
            depth -= 1
            if depth == 0:
                return i
    return len(masked) - 1


def split_top_level(text: str):
    """Splits on commas that are not inside generics or brackets."""
    parts, depth, cur = [], 0, ""
    for ch in text:
        if ch in "<([":
            depth += 1
        elif ch in ">)]":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    return [p.strip() for p in parts if p.strip()]

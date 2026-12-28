"""
BugBefore on the command line and in CI. Compares two git revisions of a repository.

    python cli.py --repo . --base origin/main --head HEAD
    python cli.py --base main --format json --fail-on review

Exit code 1 means the change reached the --fail-on level, 2 means it could not be checked.
"""
import argparse
import io
import os
import subprocess
import sys
import tarfile
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from core.scan import scan_project
from review.diff import parse_diff
from review.pull_request import review_change, to_markdown


def git(repo: str, *args: str) -> bytes:
    result = subprocess.run(["git", "-C", repo, *args], capture_output=True)
    if result.returncode:
        raise SystemExit2(result.stderr.decode(errors="replace").strip() or f"git {args[0]} failed")
    return result.stdout


class SystemExit2(Exception):
    pass


def checkout(repo: str, revision: str, folder: str):
    """Exports a revision without touching the working tree."""
    with tarfile.open(fileobj=io.BytesIO(git(repo, "archive", "--format=tar", revision))) as t:
        t.extractall(folder, filter="data")


def main() -> int:
    parser = argparse.ArgumentParser(description="Find what a change breaks before you push it.")
    parser.add_argument("--repo", default=".", help="path of the git repository")
    parser.add_argument("--base", default="origin/main", help="revision to compare with (default: origin/main)")
    parser.add_argument("--head", default="HEAD", help="revision to review (default: HEAD)")
    parser.add_argument("--format", choices=["markdown", "json"], default="markdown")
    parser.add_argument("--output", help="write the report to this file as well")
    parser.add_argument("--fail-on", choices=["block", "review", "never"], default="block")
    args = parser.parse_args()
    try:
        for revision in (args.base, args.head):
            if revision.startswith("-"):
                raise SystemExit2(f"Invalid revision: {revision}")
        # Like a pull request: compare with the point where the branch started
        base = git(args.repo, "merge-base", args.base, args.head).decode().strip()
        top = git(args.repo, "rev-parse", "--show-toplevel").decode().strip()
        diff = git(top, "-c", "core.quotePath=false", "diff", "--no-color", "--no-ext-diff", "-M", "--src-prefix=a/", "--dst-prefix=b/", base, args.head)
        with tempfile.TemporaryDirectory() as tmp:
            old_dir, new_dir = os.path.join(tmp, "old"), os.path.join(tmp, "new")
            for revision, folder in ((base, old_dir), (args.head, new_dir)):
                os.mkdir(folder)
                checkout(top, revision, folder)
            name = os.path.basename(top)
            result = review_change(scan_project(old_dir, name), scan_project(new_dir, name),
                                   parse_diff(diff.decode("utf-8", errors="replace")))
    except (SystemExit2, FileNotFoundError, tarfile.TarError) as e:
        print(f"BugBefore could not check this change: {e}", file=sys.stderr)
        return 2
    report = to_markdown(result) if args.format == "markdown" else result.model_dump_json(indent=2)
    print(report)
    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(report)
    failing = {"block": ["BLOCK"], "review": ["BLOCK", "REVIEW"], "never": []}[args.fail_on]
    return int(result.verdict in failing)


if __name__ == "__main__":
    sys.exit(main())

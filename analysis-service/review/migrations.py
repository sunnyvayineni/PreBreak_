"""Checks SQL migrations for data loss, long locks and code that still uses what they remove."""
import os
import re
from typing import List, Optional, Tuple

from core.scan import Scan
from impact.impact_engine import ImpactEngine
from models.schemas import GraphNode, MigrationStatement

_TOKENS = re.compile(r"'(?:''|[^'])*'|\$(\w*)\$.*?\$\1\$|--[^\n]*|/\*.*?\*/", re.S)
_NAME = r'((?:["`\[]?\w+["`\]]?\.)?["`\[]?\w+["`\]]?)'
_IF = r'(?:IF\s+(?:NOT\s+)?EXISTS\s+)?'


def _bare(name: str) -> str:
    return re.sub(r'["`\[\]]', '', name.split(".")[-1]).lower()


def split_statements(sql: str) -> List[Tuple[int, str]]:
    """(line, statement) pairs, ignoring semicolons inside strings, comments and function bodies."""
    masked = _TOKENS.sub(lambda m: re.sub(r'[^\n]', ' ', m.group()) if m.group().startswith(("--", "/*"))
                         else re.sub(r'[;\n]', lambda c: "\n" if c.group() == "\n" else "_", m.group()), sql)
    result, start = [], 0
    for end in [m.start() for m in re.finditer(";", masked)] + [len(masked)]:
        if masked[start:end].strip():
            lead = len(masked[start:end]) - len(masked[start:end].lstrip())
            result.append((sql.count("\n", 0, start + lead) + 1, masked[start + lead:end].strip()))
        start = end + 1
    return result


def _entity(scan: Scan, table: str) -> Optional[GraphNode]:
    return next((n for n in scan.nodes.values() if (n.details.get("table") or "").split(".")[-1].lower() == table), None)


def _references(scan: Scan, table: str, column: Optional[str]) -> List[str]:
    """Places in the code that map or query the table or column."""
    found: List[str] = []
    entity = _entity(scan, table)
    if entity:
        fields = entity.details.get("fields") or {}
        if column is None:
            found.append(f"`{entity.label}` is mapped to `{table}` ({entity.file_path}:{entity.line_number})")
        for name, f in fields.items():
            if column and f.get("column", "").lower() == column:
                found.append(f"`{entity.label}.{name}` is mapped to `{column}` ({entity.file_path}:{f.get('line', entity.line_number)})")
    # Raw SQL in the code: a string that mentions the table (and the column)
    for path in sorted({n.file_path for n in scan.nodes.values() if n.layer.value != "TEST"}):
        try:
            lines = scan.read(path).split("\n")
        except FileNotFoundError:
            continue
        for i, line in enumerate(lines):
            if (re.search(rf'["\'`].*\b(?:FROM|JOIN|INTO|UPDATE)\s+["`]?{re.escape(table)}\b', line, re.I)
                    and (column is None or re.search(rf'\b{re.escape(column)}\b', line, re.I))):
                found.append(f"SQL query at {path}:{i + 1}")
    return found


def _check(sql: str) -> List[dict]:
    """Every rule that matches one statement."""
    hits: List[dict] = []

    def hit(risk, title, why, fix, table=None, column=None, removes=False):
        hits.append(dict(risk=risk, title=title, why=why, fix=fix, table=_bare(table) if table else None,
                         column=_bare(column) if column else None, removes=removes))

    if m := re.match(rf'DROP\s+TABLE\s+{_IF}{_NAME}', sql, re.I):
        hit("CRITICAL", "Drops a table", "The data is deleted permanently, and code that uses the table fails.",
            "Remove every use from the code, deploy, take a backup, and only then drop the table.", m[1], removes=True)
    if m := re.match(rf'TRUNCATE\s+(?:TABLE\s+)?{_NAME}', sql, re.I):
        hit("CRITICAL", "Deletes all rows", "TRUNCATE empties the table permanently.", "Take a backup, or delete a limited set of rows.", m[1])
    if m := re.match(rf'DELETE\s+FROM\s+{_NAME}(?!.*\bWHERE\b)', sql, re.I | re.S):
        hit("CRITICAL", "Deletes all rows", "There is no WHERE clause.", "Add a WHERE clause and delete in batches.", m[1])
    if m := re.match(rf'UPDATE\s+{_NAME}\s+SET\b(?!.*\bWHERE\b)', sql, re.I | re.S):
        hit("HIGH", "Updates every row", "Without a WHERE clause the statement rewrites and locks the whole table.", "Update in batches by id range.", m[1])
    if (m := re.match(rf'CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?!.*\bCONCURRENTLY\b).*?\bON\s+(?:ONLY\s+)?{_NAME}', sql, re.I | re.S)):
        hit("MEDIUM", "Index blocks writes", "On PostgreSQL, a plain CREATE INDEX blocks inserts, updates and deletes until it finishes.",
            "Use CREATE INDEX CONCURRENTLY, in a migration that runs outside a transaction.", m[1])

    alter = re.match(rf'ALTER\s+TABLE\s+(?:ONLY\s+)?{_IF}(?:ONLY\s+)?{_NAME}\s+(.*)', sql, re.I | re.S)
    if not alter:
        return hits
    table = alter[1]
    if m := re.match(r'RENAME\s+TO\s+(\S+)', alter[2], re.I):
        hit("CRITICAL", "Renames a table", "Running code still uses the old name and fails as soon as this is applied.",
            "Create a view with the old name, or deploy the new mapping and the rename together in a maintenance window.", table, removes=True)
    # Split on commas outside parentheses: ALTER TABLE t ADD a int, DROP b
    for action in re.split(r',(?![^(]*\))', alter[2]):
        action = action.strip()
        if m := re.match(rf'DROP\s+(?:COLUMN\s+)?{_IF}(?!CONSTRAINT\b|INDEX\b|KEY\b|PRIMARY\b|FOREIGN\b){_NAME}', action, re.I):
            hit("CRITICAL", "Drops a column", "The data is deleted permanently, and code that reads or writes the column fails.",
                "Remove the column from the code and deploy that first. Drop it in a later release.", table, m[1], True)
        elif m := re.match(rf'(?:RENAME\s+(?:COLUMN\s+)?{_NAME}\s+TO\b|CHANGE\s+(?:COLUMN\s+)?{_NAME})', action, re.I):
            hit("CRITICAL", "Renames a column", "Running code still uses the old name and fails as soon as this is applied.",
                "Add the new column, write to both, copy the data, switch reads, then drop the old one.", table, m[1] or m[2], True)
        elif m := re.match(rf'(?:ALTER\s+(?:COLUMN\s+)?{_NAME}\s+(?:SET\s+DATA\s+)?TYPE\b|MODIFY\s+(?:COLUMN\s+)?{_NAME})', action, re.I):
            hit("HIGH", "Changes a column type", "Most type changes rewrite the table under an exclusive lock, and values may not fit the new type.",
                "Add a new column with the new type, copy the data in batches, then switch over.", table, m[1] or m[2])
        elif m := re.match(rf'ALTER\s+(?:COLUMN\s+)?{_NAME}\s+SET\s+NOT\s+NULL', action, re.I):
            hit("HIGH", "Makes a column required", "Fails if any row has a NULL, and scans the whole table under an exclusive lock.",
                "Backfill NULLs, add a CHECK (col IS NOT NULL) NOT VALID constraint, validate it, then set NOT NULL.", table, m[1])
        elif re.match(r'ADD\s+(?:CONSTRAINT\s+\S+\s+)?(?:FOREIGN\s+KEY|CHECK)\b', action, re.I):
            if not re.search(r'NOT\s+VALID', action, re.I):
                hit("MEDIUM", "Constraint checks every row", "Adding it scans the whole table while blocking writes.",
                    "Add it as NOT VALID, then run VALIDATE CONSTRAINT separately.", table)
        elif re.match(r'ADD\s+(?:CONSTRAINT\s+\S+\s+)?(?:UNIQUE|PRIMARY\s+KEY)\b', action, re.I):
            hit("MEDIUM", "Builds an index under a lock", "Fails if duplicates exist, and blocks the table while the index is built.",
                "Create a unique index CONCURRENTLY first, then attach it with USING INDEX.", table)
        elif m := re.match(rf'ADD\s+(?:COLUMN\s+)?{_IF}(?!CONSTRAINT\b|INDEX\b|KEY\b){_NAME}\s', action, re.I):
            if re.search(r'NOT\s+NULL', action, re.I) and not re.search(r'\bDEFAULT\b|GENERATED|SERIAL', action, re.I):
                hit("HIGH", "Adds a required column without a default", "Fails if the table has rows, and older running code that inserts without it breaks.",
                    "Add it as nullable, backfill the existing rows, then set NOT NULL.", table, m[1])
    return hits


def check_migration(scan: Scan, sql: str) -> List[MigrationStatement]:
    results = []
    for line, statement in split_statements(sql):
        for h in _check(statement) or [None]:
            if h is None:
                results.append(MigrationStatement(line=line, sql=statement, risk="LOW", title="No known hazard",
                                                  explanation="None of the rules match this statement.", remediation=""))
                continue
            references = _references(scan, h["table"], h["column"]) if h["table"] else []
            impact = None
            entity = _entity(scan, h["table"]) if h["table"] else None
            # A change to a mapped table reaches everything that depends on its entity
            if entity and (h["removes"] is False or references):
                impact = ImpactEngine.analyze_impact(scan.graph, scan.nodes, entity.id)
            why = h["why"]
            if h["removes"]:
                why += " The code still uses it." if references else " No use of it was found in this project's code, but other services may use it."
            results.append(MigrationStatement(
                line=line, sql=statement, risk=h["risk"], title=h["title"], table=h["table"], column=h["column"],
                explanation=why, remediation=h["fix"], code_references=references,
                affected_apis=impact.affected_apis if impact else [], affected_tests=impact.affected_tests if impact else []))
    return results


def migration_files(scan: Scan) -> List[str]:
    skip = {".git", "node_modules", "target", "build", "dist", ".next", "__pycache__", ".venv", "venv"}
    found = []
    for root, dirs, files in os.walk(scan.path):
        dirs[:] = [d for d in dirs if d not in skip]
        found += [os.path.relpath(os.path.join(root, f), scan.path) for f in files if f.endswith(".sql")]
    return sorted(found)

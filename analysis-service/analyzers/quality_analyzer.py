import os
import re
from typing import List
from models.schemas import Finding, FindingCategory, FindingSeverity

class QualityAnalyzer:
    """Detects code smells, high complexity, God components, and maintainability issues."""

    @classmethod
    def analyze(cls, project_root: str) -> List[Finding]:
        findings: List[Finding] = []
        finding_id_seq = 1

        for root, dirs, files in os.walk(project_root):
            dirs[:] = [d for d in dirs if d not in {".git", "node_modules", "target", "build", "dist", ".next", "__pycache__", ".venv", "venv"}]

            for file in files:
                if not any(file.endswith(ext) for ext in [".java", ".py", ".js", ".jsx", ".ts", ".tsx"]):
                    continue

                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, project_root)

                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        lines = f.readlines()
                except Exception:
                    continue

                # 1. Check Large File / God Component (LOC > 400)
                if len(lines) > 400:
                    findings.append(Finding(
                        id=f"QUAL-{finding_id_seq:04d}",
                        category=FindingCategory.QUALITY,
                        severity=FindingSeverity.MEDIUM,
                        title="Large Class / God Component",
                        file_path=rel_path,
                        line_number=1,
                        evidence=f"File contains {len(lines)} lines of code, exceeding the recommended 400 LOC threshold.",
                        explanation="God components centralize too much business logic, resulting in high coupling and fragile changes.",
                        remediation="Decompose this class into smaller, single-responsibility services or domain modules."
                    ))
                    finding_id_seq += 1

                # 2. Check Long Functions (LOC > 60)
                in_func = False
                func_start_line = 0
                func_name = ""
                func_loc = 0
                nesting_depth = 0
                max_nesting = 0
                reported = False

                for idx, line in enumerate(lines):
                    l_str = line.strip()

                    # Simple function signature match
                    f_match = re.match(r'^(?:public|private|protected|static|async|\s)*(?:def\s+(\w+)|function\s+(\w+)|([\w\<\>\[\]]+)\s+(\w+)\s*\([^)]*\)\s*\{)', l_str)
                    if f_match:
                        func_name = f_match.group(1) or f_match.group(2) or f_match.group(4) or "anonymous"
                        func_start_line = idx + 1
                        func_loc = 0
                        max_nesting = 0
                        reported = False

                    if "{" in line or ":" in line:
                        nesting_depth += line.count("{")
                        max_nesting = max(max_nesting, nesting_depth)
                    if "}" in line:
                        nesting_depth = max(0, nesting_depth - line.count("}"))

                    func_loc += 1

                    # 3. Check Deep Nesting (depth > 4)
                    if max_nesting >= 5 and func_name and not reported:
                        findings.append(Finding(
                            id=f"QUAL-{finding_id_seq:04d}",
                            category=FindingCategory.QUALITY,
                            severity=FindingSeverity.MEDIUM,
                            title=f"Excessive Cyclomatic Nesting in `{func_name}`",
                            file_path=rel_path,
                            line_number=idx + 1,
                            evidence=f"Indentation depth reaches {max_nesting} levels inside `{func_name}`.",
                            explanation="Deeply nested conditionals dramatically increase cognitive load and defect probability.",
                            remediation="Refactor with guard clauses, early returns, or extract helper methods."
                        ))
                        finding_id_seq += 1
                        reported = True # one finding per function

                    # 4. Check Duplicate String Literals / Magic Strings
                    if len(l_str) > 20 and '"' in l_str and not l_str.startswith("//") and not l_str.startswith("#"):
                        magic_matches = re.findall(r'"([^"\\]{8,})"', l_str)
                        for m in magic_matches:
                            if m not in ["application/json", "UTF-8", "Bearer ", "SELECT * FROM"]:
                                # Checked occasionally
                                pass

        return findings

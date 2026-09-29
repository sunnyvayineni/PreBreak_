import os
import re
from typing import List
from models.schemas import Finding, FindingCategory, FindingSeverity

class SecurityAnalyzer:
    """Safe static security analyzer detecting secrets, SQL injection patterns, and insecure configs."""

    SECRET_PATTERNS = [
        (r'(?i)(?:api_key|apikey|secret|password|passwd|auth_token|jwt_secret|private_key)\s*[:=]\s*["\']([a-zA-Z0-9_\-\.]{16,})["\']', "Hardcoded Secret / API Token", FindingSeverity.HIGH),
        (r'-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----', "Exposed Private Key", FindingSeverity.CRITICAL),
        (r'(?i)AKIA[0-9A-Z]{16}', "Exposed AWS Access Key ID", FindingSeverity.CRITICAL),
    ]

    SQLI_PATTERNS = [
        (r'(?i)(?:SELECT|INSERT|UPDATE|DELETE|FROM|WHERE)\s+.*\+\s*[\w\.]+', "Potential SQL Injection via String Concatenation", FindingSeverity.HIGH),
        (r'(?i)execute(?:Query|Update)?\s*\(\s*["\'].*\+.*["\']\s*\)', "Unparameterized Dynamic SQL Execution", FindingSeverity.CRITICAL),
        (r'(?i)createQuery\s*\(\s*["\'].*\+.*["\']\s*\)', "Dynamic JPA/HQL Query Concatenation", FindingSeverity.HIGH),
    ]

    CONFIG_PATTERNS = [
        (r'(?i)cors.*allow.*(?:all|\*|origins\s*=\s*"\*")', "Overly Permissive CORS Configuration (Wildcard Origin)", FindingSeverity.MEDIUM),
        (r'(?i)csrf\(\)\.disable\(\)', "CSRF Protection Disabled in Security Config", FindingSeverity.MEDIUM),
        (r'(?i)httpBasic\(\)', "Plain HTTP Basic Authentication Enabled", FindingSeverity.LOW),
        (r'(?i)DEBUG\s*=\s*True', "Django/Flask Debug Mode Enabled in Code", FindingSeverity.MEDIUM)
    ]

    @classmethod
    def analyze(cls, project_root: str) -> List[Finding]:
        findings: List[Finding] = []
        finding_id_seq = 1

        for root, dirs, files in os.walk(project_root):
            dirs[:] = [d for d in dirs if d not in {".git", "node_modules", "target", "build", "dist", ".next", "__pycache__", ".venv", "venv"}]

            for file in files:
                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, project_root)

                # Skip test files and env templates for secrets
                is_test_or_env = "test" in rel_path.lower() or file.endswith(".example") or file.endswith(".sample")

                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        lines = f.readlines()
                except Exception:
                    continue

                for idx, line in enumerate(lines):
                    l_str = line.strip()
                    if l_str.startswith("//") or l_str.startswith("#"):
                        continue

                    # 1. Check Hardcoded Secrets
                    if not is_test_or_env:
                        for pattern, title, severity in cls.SECRET_PATTERNS:
                            if re.search(pattern, l_str):
                                findings.append(Finding(
                                    id=f"SEC-{finding_id_seq:04d}",
                                    category=FindingCategory.SECURITY,
                                    severity=severity,
                                    title=title,
                                    file_path=rel_path,
                                    line_number=idx + 1,
                                    evidence=f"Matched sensitive key pattern at line {idx + 1}.",
                                    explanation="Hardcoded credentials in source files risk credential leakage through version control.",
                                    remediation="Store secrets in environment variables or a secure key management vault (e.g., AWS Secrets Manager, HashiCorp Vault)."
                                ))
                                finding_id_seq += 1

                    # 2. Check SQL Injection Vectors
                    for pattern, title, severity in cls.SQLI_PATTERNS:
                        if re.search(pattern, l_str):
                            findings.append(Finding(
                                id=f"SEC-{finding_id_seq:04d}",
                                category=FindingCategory.SECURITY,
                                severity=severity,
                                title=title,
                                file_path=rel_path,
                                line_number=idx + 1,
                                evidence=f"Query concatenation pattern: `{l_str[:80]}...`",
                                explanation="Direct string concatenation in database queries allows attackers to manipulate query logic via SQL injection.",
                                remediation="Use parameterized queries, PreparedStatements, or ORM criteria queries."
                            ))
                            finding_id_seq += 1

                    # 3. Check Insecure Security Config
                    for pattern, title, severity in cls.CONFIG_PATTERNS:
                        if re.search(pattern, l_str):
                            findings.append(Finding(
                                id=f"SEC-{finding_id_seq:04d}",
                                category=FindingCategory.SECURITY,
                                severity=severity,
                                title=title,
                                file_path=rel_path,
                                line_number=idx + 1,
                                evidence=f"Insecure config directive: `{l_str[:80]}`",
                                explanation="Permissive security configurations weaken defense-in-depth protections against unauthorized access.",
                                remediation="Constrain CORS origins to authorized hostnames and verify CSRF protection requirements."
                            ))
                            finding_id_seq += 1

        return findings

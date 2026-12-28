import os
import re
from typing import List
from models.schemas import Finding, FindingCategory, FindingSeverity

class SecurityAnalyzer:
    """Safe static security analyzer detecting secrets, SQL injection patterns, and insecure configs."""

    SECRET_PATTERNS = [
        (r'\b(?:sk|rk)_live_[0-9a-zA-Z]{10,}', "Exposed Live Payment API Key", FindingSeverity.CRITICAL),
        (r'(?i)(?:api_key|apikey|secret|password|passwd|auth_token|jwt_secret|private_key)\s*[:=]\s*["\']([a-zA-Z0-9_\-\.]{16,})["\']', "Hardcoded Secret / API Token", FindingSeverity.HIGH),
        (r'-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----', "Exposed Private Key", FindingSeverity.CRITICAL),
        (r'(?i)AKIA[0-9A-Z]{16}', "Exposed AWS Access Key ID", FindingSeverity.CRITICAL),
    ]

    # Config files do not quote their values: app.jwt.secret=abc...
    CONFIG_EXTENSIONS = (".properties", ".yml", ".yaml", ".env", ".ini", ".cfg", ".toml", ".conf")
    CONFIG_SECRET = (r'(?i)(?:api[._-]?key|secret|password|passwd|auth[._-]?token|private[._-]?key)\s*[:=]\s*([a-zA-Z0-9_\-\.+/=]{16,})\s*(?:#.*)?$',
                     "Hardcoded Secret in Configuration File", FindingSeverity.HIGH)
    PLACEHOLDER = re.compile(r'(?i)your[_-]|example|change[_-]?me|placeholder|<.+>')
    MAX_FILE_BYTES = 1_000_000

    SQLI_PATTERNS = [
        (r'(?i)["\'`][^"\'`]*\b(?:SELECT\s.+\sFROM|INSERT\s+INTO|UPDATE\s+\S+\s+SET|DELETE\s+FROM)\b.*["\'`]\s*\+\s*\w', "Potential SQL Injection via String Concatenation", FindingSeverity.HIGH),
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
                    if os.path.getsize(file_path) > cls.MAX_FILE_BYTES or file in ("package-lock.json", "yarn.lock"):
                        continue
                    with open(file_path, "rb") as f:
                        raw = f.read()
                    if b"\0" in raw:  # binary
                        continue
                    lines = raw.decode("utf-8", errors="ignore").splitlines()
                except Exception:
                    continue

                for idx, line in enumerate(lines):
                    l_str = line.strip()
                    if l_str.startswith("//") or l_str.startswith("#"):
                        continue

                    # 1. Check Hardcoded Secrets
                    if not is_test_or_env:
                        is_config = file.endswith(cls.CONFIG_EXTENSIONS) or file.startswith(".env")
                        for pattern, title, severity in cls.SECRET_PATTERNS + ([cls.CONFIG_SECRET] if is_config else []):
                            if re.search(pattern, l_str) and not cls.PLACEHOLDER.search(l_str):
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
                                break  # one finding per line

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

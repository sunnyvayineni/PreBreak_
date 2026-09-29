import os
from typing import Dict, List, Set

class LanguageDetector:
    """Detects languages, frameworks, package managers, and databases in a codebase."""

    TECH_SIGNATURES = {
        "Spring Boot": ["pom.xml", "build.gradle", "@SpringBootApplication"],
        "Next.js": ["next.config.js", "next.config.mjs", "next.config.ts"],
        "React": ["package.json", "react", "react-dom", "jsx", "tsx"],
        "FastAPI": ["fastapi", "uvicorn", "main.py"],
        "Express": ["express", "app.listen"],
        "Docker": ["Dockerfile", "docker-compose.yml", "docker-compose.yaml"],
        "PostgreSQL": ["postgresql", "psycopg2", "pg", "hibernate.dialect.*PostgreSQL", "spring.datasource.url.*postgresql"],
        "Redis": ["redis", "ioredis", "spring-boot-starter-data-redis"],
        "Maven": ["pom.xml"],
        "Gradle": ["build.gradle", "build.gradle.kts"],
        "TypeScript": ["tsconfig.json", ".ts", ".tsx"],
        "Tailwind CSS": ["tailwind.config.js", "tailwind.config.ts"],
        "JUnit": ["junit-jupiter", "@Test"],
        "Jest/Vitest": ["jest", "vitest", ".test.ts", ".test.js", ".spec.ts", ".spec.js"]
    }

    FILE_EXTENSIONS = {
        ".java": "Java",
        ".py": "Python",
        ".js": "JavaScript",
        ".jsx": "JavaScript (React)",
        ".ts": "TypeScript",
        ".tsx": "TypeScript (React)",
        ".go": "Go",
        ".rs": "Rust",
        ".cpp": "C++",
        ".c": "C",
        ".cs": "C#",
        ".rb": "Ruby",
        ".php": "PHP",
        ".html": "HTML",
        ".css": "CSS",
        ".sql": "SQL"
    }

    @classmethod
    def detect(cls, root_path: str) -> Dict[str, any]:
        detected_languages: Dict[str, int] = {}
        detected_tech: Set[str] = set()
        file_count = 0

        for root, dirs, files in os.walk(root_path):
            # Skip ignored directories
            dirs[:] = [d for d in dirs if d not in {".git", "node_modules", "target", "build", "dist", ".next", "__pycache__", ".venv", "venv"}]
            
            for file in files:
                file_count += 1
                _, ext = os.path.splitext(file)
                if ext in cls.FILE_EXTENSIONS:
                    lang = cls.FILE_EXTENSIONS[ext]
                    detected_languages[lang] = detected_languages.get(lang, 0) + 1
                
                # Check file names for signatures
                for tech, sigs in cls.TECH_SIGNATURES.items():
                    for sig in sigs:
                        if file == sig or sig.startswith(".") and file.endswith(sig):
                            detected_tech.add(tech)

                # Inspect configuration files for keywords
                if file in ["package.json", "pom.xml", "requirements.txt", "application.properties", "application.yml", "Dockerfile"]:
                    full_p = os.path.join(root, file)
                    try:
                        with open(full_p, "r", encoding="utf-8", errors="ignore") as f:
                            content = f.read(10000)
                            for tech, sigs in cls.TECH_SIGNATURES.items():
                                for sig in sigs:
                                    if sig in content:
                                        detected_tech.add(tech)
                    except Exception:
                        pass

        # Determine primary language
        primary_language = "Unknown"
        if detected_languages:
            primary_language = max(detected_languages.items(), key=lambda x: x[1])[0]

        frameworks = [t for t in detected_tech if t in ["Spring Boot", "Next.js", "React", "FastAPI", "Express", "Tailwind CSS"]]

        return {
            "primary_language": primary_language,
            "detected_languages": list(detected_languages.keys()),
            "detected_technologies": sorted(list(detected_tech)),
            "frameworks": frameworks,
            "total_files": file_count
        }

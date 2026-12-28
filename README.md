# PreBreak 🚀

> **Know what breaks before you push.**  
> Change impact analysis for Java, TypeScript and Python codebases.

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)]()
[![Platform](https://img.shields.io/badge/stack-Next.js%20%7C%20Spring%20Boot%20%7C%20FastAPI%20%7C%20PostgreSQL-blue.svg)]()
[![License](https://img.shields.io/badge/license-MIT-green.svg)]()

---

## 💡 What is PreBreak?

When working in complex, fast-growing software projects, every minor modification to a service, API, database schema, or utility function can trigger unforeseen cascading failures across dependent modules.

**PreBreak** is a developer SaaS platform that parses and understands your existing codebase through **deterministic AST static analysis and graph computation**.

### The Core Question Answered:
> *"Know what breaks before you push: If I change this component, what else could break?"*

---

## 🌟 What It Does

- **Change impact**: pick a class, function, endpoint or component and see every caller, endpoint, screen and test that depends on it.
- **Pull request review**: paste a `git diff` or a GitHub pull request URL. PreBreak applies the change to a copy of your code and reports removed endpoints, changed signatures with the exact lines that still use the old one, payload fields that break clients, new findings, and the tests to run.
- **API compatibility**: lists your endpoints and who calls them. Upload a newer version to see which ones break.
- **Database migration check**: finds data loss, long locks, and columns your code still uses, before you run the SQL.
- **Findings**: leaked keys, SQL injection patterns, N+1 queries, untested services and more, shown on the line they refer to.
- **AI Co-Pilot**: answers from your project's graph. Add a Gemini, OpenAI or Anthropic key in Settings to have a model phrase the answers.

Supported code: Java (Spring, JPA), TypeScript and JavaScript (React, Next.js, Express), Python (FastAPI, Flask, SQLAlchemy).

PreBreak reads code without running it. It cannot see calls made through reflection, dynamic imports or other repositories, so treat "no breaking changes found" as a strong hint, not a guarantee.

---

## 🔁 Use It Before You Push, and in CI

```bash
pip install pydantic networkx
python analysis-service/cli.py --repo /path/to/your/repo --base origin/main
```

The exit code is 1 when the change breaks something, so it also works as a git pre-push hook. To check every pull request on GitHub, add `.github/workflows/prebreak.yml` to your repository:

```yaml
name: PreBreak
on: pull_request
permissions:
  contents: read
jobs:
  impact:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: sunnyvayineni/PreBreak_@main
        with:
          fail-on: block # or: review, never
```

The report appears in the job summary. The PreBreak repository has to be public, or shared with your other repositories, for this to work.

---

## 🏗️ Architecture Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide Icons, Interactive Graph Canvas.
- **Backend Orchestrator**: Java 17+, Spring Boot 3.x, Spring Data JPA, Spring Security, JWT Auth.
- **Analysis Engine**: Python 3.13, FastAPI, NetworkX, static parsers.
- **Data & Cache**: PostgreSQL 16 (relational schema & graph storage), Redis 7 (job queue & rate limiting).
- **Containerization**: Docker Compose.

---

## 🚀 Quick Start (Docker Compose)

```bash
./start.sh          # Docker: builds and starts everything, and creates .env with a private JWT secret
./start.sh local    # without Docker: needs Python 3.13, Java 17, Maven and Node 22
```

- App: http://localhost:3000
- Backend API: http://localhost:8080/api
- Analysis engine: http://localhost:8000/docs

The ShopSphere demo is open to everyone. Sign up to import your own projects; only your account can see them.

---

## 🧪 Demo Project Included: ShopSphere

PreBreak includes a controlled multi-tier e-commerce sample codebase located in `/demo-project` (`ShopSphere`) with realistic cross-layer dependencies (React -> Spring Boot -> PostgreSQL) to demonstrate instant change impact analysis on `OrderService.java`.

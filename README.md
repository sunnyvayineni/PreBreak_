# PreBreak 🚀

> **Know what breaks before you push.**  
> AI-powered Software Engineering Analyzer & Cascading Blast Radius Intelligence Platform.

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)]()
[![Platform](https://img.shields.io/badge/stack-Next.js%20%7C%20Spring%20Boot%20%7C%20FastAPI%20%7C%20PostgreSQL-blue.svg)]()
[![License](https://img.shields.io/badge/license-MIT-green.svg)]()

---

## 💡 What is PreBreak?

When working in complex, fast-growing software projects, every minor modification to a service, API, database schema, or utility function can trigger unforeseen cascading failures across dependent modules.

**PreBreak** is a developer SaaS platform that parses and understands your existing codebase through **deterministic AST static analysis and graph computation** before using Google Gemini to explain the engineering consequences.

### The Core Question Answered:
> *"Know what breaks before you push: If I change this component, what else could break?"*

---

## 🌟 Key Capabilities

- **🔍 Multi-Language AST Analysis**: Extracts classes, functions, methods, API endpoints (`@RestController`, Express, FastAPI), ORM entities, and unit tests for Java, TypeScript/JavaScript, and Python.
- **🕸️ Interactive Architecture Map**: Multi-layer dependency canvas categorizing code into *Frontend*, *API Controllers*, *Business Services*, *Persistence Repositories*, *Database Models*, and *Tests*.
- **💥 Change Impact Simulator (Flagship)**: Pick any function, class, or file to simulate direct/indirect impact radii, affected API surfaces, downstream UI components, affected database entities, and test suites requiring re-validation.
- **🛡️ Static Security & Quality Engine**: Identifies hardcoded credentials, SQL injection surfaces, deep coupling, God components, cyclical dependencies, and missing test coverage.
- **🧠 Grounded AI Reasoning**: Integrates Google Gemini Pro with validated structural graph evidence (zero hallucinations).
- **📊 Engineering Health Index**: Computes real, rule-based engineering scores for maintainability, security, architecture, and testing.

---

## 🏗️ Architecture Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide Icons, Interactive Graph Canvas.
- **Backend Orchestrator**: Java 17+, Spring Boot 3.x, Spring Data JPA, Spring Security, JWT Auth.
- **Analysis Engine**: Python 3.13, FastAPI, NetworkX, AST Parsing Engine.
- **Data & Cache**: PostgreSQL 16 (relational schema & graph storage), Redis 7 (job queue & rate limiting).
- **Containerization**: Docker Compose.

---

## 🚀 Quick Start (Docker Compose)

```bash
# 1. Clone repository & copy environment variables
cp .env.example .env

# 2. Spin up all services (Postgres, Redis, Analysis Service, Backend, Frontend)
docker compose up --build -d

# 3. Access Services:
# - Frontend Application: http://localhost:3000
# - Backend API:         http://localhost:8080/api
# - Analysis Service:    http://localhost:8000/docs
```

---

## 🧪 Demo Project Included: ShopSphere

DevPilot includes a controlled multi-tier e-commerce sample codebase located in `/demo-project` (`ShopSphere`) with realistic cross-layer dependencies (React -> Spring Boot -> PostgreSQL) to demonstrate instant change impact analysis on `OrderService.java`.

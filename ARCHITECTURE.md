# DevPilot — System Architecture & Design Specification

## 1. System Overview

DevPilot is an AI-powered Software Engineering Analyzer designed around the fundamental engineering question: **"If I change this component, what else could break?"**

Unlike generic AI coding assistants, DevPilot operates on a **Deterministic Static Analysis First, AI Explanation Second** paradigm. It extracts concrete AST symbols, constructs multi-layer directed dependency graphs, detects architectural smells/vulnerabilities, and injects validated deterministic graph evidence into Google Gemini for grounded engineering reasoning.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                              DEV PILOT PLATFORM                              │
└──────────────────────────────────────────────────────────────────────────────┘
                                       │
        ┌──────────────────────────────┼──────────────────────────────┐
        │                              │                              │
        ▼                              ▼                              ▼
┌───────────────────┐        ┌───────────────────┐        ┌───────────────────┐
│     FRONTEND      │        │    SPRING BOOT    │        │  FASTAPI ANALYSIS │
│   (Next.js 14)    │ ◄────► │    ORCHESTRATOR   │ ◄────► │      ENGINE       │
│  React Flow Graph │  REST  │  PostgreSQL/Redis │  REST  │  AST / NetworkX   │
│ JetBrains UI/Dark │  /JWT  │    Auth & State   │  JSON  │ Deterministic Core│
└───────────────────┘        └───────────────────┘        └───────────────────┘
                                       │                            │
                                       ▼                            ▼
                             ┌───────────────────┐        ┌───────────────────┐
                             │    POSTGRESQL     │        │    GEMINI PRO     │
                             │  Relational Model │        │ Grounded AI Expl. │
                             │  Analysis Records │        │  Change Reasoning │
                             └───────────────────┘        └───────────────────┘
```

---

## 2. Core Service Boundaries

### 2.1. Frontend (`/frontend`)
- **Framework**: Next.js 14 (App Router) + TypeScript + Tailwind CSS.
- **Design Tokens**: Dark-first SaaS palette (`#0B0D10` background, `#171B23` cards, `#6C63FF` accent, JetBrains Mono font).
- **Graph Visualizer**: Interactive multi-layer architecture canvas supporting Node Selection, Path Highlighting, Ripple-effect Impact Propagation, and Layer Filtering (Frontend -> API -> Service -> Model -> Database -> Test).
- **Core Views**:
  - Landing Page & Value Showcase
  - Project Workspace Dashboard
  - Interactive Architecture Canvas
  - Change Impact Simulator & Risk Meter
  - Static Findings & Code Smells Explorer
  - Code Viewer with highlighted affected lines
  - Project-Aware AI Engineering Assistant
  - PDF/Markdown Engineering Report Generator

### 2.2. Backend Orchestrator (`/backend`)
- **Framework**: Java 17+, Spring Boot 3.x, Spring Data JPA, Spring Security with JWT.
- **Data Store**: PostgreSQL 16 (Relational state, users, projects, runs, nodes, edges, findings).
- **Cache / Job Queue**: Redis 7 (Async analysis job queuing, rate limiting, token revocation).
- **Responsibilities**:
  - Secure Authentication & Role-Based Access (USER, ADMIN, TEAM_MEMBER, TEAM_ADMIN).
  - Project Management & Workspace Isolation.
  - Safe ZIP ingestion & validation.
  - Dispatching analysis jobs to Python Engine.
  - Aggregating graph metrics & engineering health scores.
  - Proxying AI explanation requests with rich context retrieval.

### 2.3. Analysis Engine (`/analysis-service`)
- **Framework**: Python 3.13, FastAPI, Uvicorn, NetworkX, Tree-sitter / AST Parsers.
- **Responsibilities**:
  - AST parsing for Multi-Language Codebases (Java, JavaScript/TypeScript, Python).
  - Extracting Symbols: Classes, Methods, Functions, API Endpoints (`@GetMapping`, `app.get`, `express.Router`), JPA Entities/Models, Database queries.
  - Graph Construction: Modeling `IMPORTS`, `CALLS`, `EXTENDS`, `USES_API`, `QUERIES_DB`, `TESTS` edges.
  - Deterministic Impact Traversal: Cycle-aware BFS/DFS to compute direct & transitive impact radii, affected API surface, affected database entities, and potentially broken unit/integration tests.
  - Quality & Security Static Visitors: Cyclomatic complexity, God class detection, circular dependencies, hardcoded secrets, SQL injection vectors, unhandled exceptions.
  - Risk Engine: Evidence-based scoring (Coupling depth, test coverage deficit, API exposure).

---

## 3. Data Flow & Change Impact Pipeline

```text
[Developer Uploads Repo ZIP]
             │
             ▼
[Spring Boot validates & stores archive safely]
             │
             ▼
[FastAPI parses AST & builds Dependency Graph (Nodes & Edges)]
             │
             ▼
[Static Analyzers evaluate Security, Quality, Performance, & Tests]
             │
             ▼
[Persist Graph Structure & Health Metrics in PostgreSQL]
             │
             ▼
[User selects Target Component in UI, e.g., 'OrderService.java']
             │
             ▼
[Graph Engine executes Transitive Impact Traversal]
             │
             ├─► Direct Dependents: [OrderController, CheckoutFlow]
             ├─► Transitive Dependents: [PaymentWebhook, InventorySync]
             ├─► Impacted APIs: [POST /api/v1/orders/checkout]
             ├─► Impacted Database Tables: [orders, order_items]
             └─► Impacted Tests: [OrderServiceTest, CheckoutIntegrationTest]
             │
             ▼
[Calculate Deterministic Risk Score & Coupling Factor]
             │
             ▼
[Inject Validated Graph Context into Gemini Pro Prompt]
             │
             ▼
[Return Comprehensive Impact Analysis & Grounded Refactoring Guidance]
```

---

## 4. Security & Isolation Principles

1. **Zero Code Execution**: Codebases are statically parsed via AST lexers/parsers. No untrusted user code is ever executed or evaluated.
2. **Safe Archive Decompression**: Zip Slip protection (validating target paths against root destination), decompression bomb bounds (max 100MB uncompressed limit, max 5,000 files).
3. **Strict Credential Sanitization**: Password hashing with BCrypt (strength 12), stateless signed JWTs with rotating refresh tokens, and strict header-based authorization.

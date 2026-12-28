# Architecture

```text
Browser -> Next.js (3000) -> Spring Boot (8080) -> PostgreSQL
                          -> FastAPI engine (8000) -> project files on disk
```

The browser only talks to Next.js, which passes `/api/backend/*` to Spring Boot and `/api/analysis/*` to the engine.

## Services

**Frontend** (`frontend/`). `src/lib/project.tsx` holds the open project for all dashboard pages. `src/lib/api.ts` is the only place that makes requests. Both color themes are defined in `src/app/globals.css`. Click sounds are made in `src/lib/sound.ts`.

**Backend** (`backend/`). Sign-up, sign-in, password change, account deletion and project records. Issues JWTs signed with `JWT_SECRET`.

**Engine** (`analysis-service/`). Checks the same JWT, so it needs the same `JWT_SECRET`. Each user's imported code is kept in a folder of its own. Scans are cached in memory and rebuilt from those files after a restart.

## How an analysis works

1. `parsers/` finds classes, functions, endpoints, fields and references in each file.
2. `graph/graph_builder.py` resolves references into a graph. An edge points from the code that depends to the code it depends on.
3. `analyzers/` look for security, performance, quality and test problems.
4. `impact/` walks the graph backwards from a component to find everything that depends on it.

`review/` compares two versions of a project: `diff.py` applies a diff to a copy, `contracts.py` compares endpoints, payloads and signatures, `migrations.py` checks SQL. `cli.py` and the GitHub Action use the same code.

## Safety

- Imported code is parsed and never run.
- Archives are limited to 100 MB and 5,000 files, and paths that leave the project folder are refused. An account can keep 20 projects.
- Docker opens the ports to this computer only. `./start.sh share` publishes the website alone, through a Cloudflare tunnel.
- Passwords are hashed with BCrypt.
- Five wrong passwords in a row pause sign-in for that account for 15 minutes. Change this under `app.auth` in `backend/src/main/resources/application.yml`. Counts are kept in memory, so a restart clears them. Someone who knows an email address can cause this pause on purpose.
- Password reset links are signed, work once and expire after 30 minutes. They are not stored. Existing sign-ins on other devices stay valid until they expire, at most 24 hours.
- Google sign-in only finishes in the browser that started it, and people are recognised by their Google id, not their email address. An existing password account is connected only after its password is entered.
- AI and GitHub keys stay in the browser tab and are sent only with the requests that need them.

## Limits

The parsers read source text. Calls made through reflection, dynamic imports, dependency injection by name or other repositories are not seen.

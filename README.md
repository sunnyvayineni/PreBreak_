# PreBreak

> **Know what breaks before you push.**  
> Change impact analysis for Java, TypeScript and Python codebases.

[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

Change one function and something far away stops working. PreBreak reads your code and shows every screen, endpoint and test that depends on the part you are about to touch.

![Change impact](docs/impact.png)

## What you can do

| You want to | Open |
| :--- | :--- |
| Know what depends on some code before you edit it | Function or class |
| Know whether a pull request breaks something | Pull request |
| Know whether a new API version breaks its clients | API version |
| Know whether a SQL migration is safe to run | Database migration |
| See how the code fits together | Map |
| Find leaked keys, slow queries and untested code | Code and problems |
| Ask in your own words | Ask a question |
| Print or share the results | Report |

Press Ctrl+K (Cmd+K on a Mac) anywhere to jump to a component, file or page.

Supported code: Java (Spring, JPA), TypeScript and JavaScript (React, Next.js, Express), Python (FastAPI, Flask, SQLAlchemy).

PreBreak reads code without running it. It cannot see calls made through reflection, dynamic imports or other repositories, so treat "no breaking changes found" as a strong hint, not a guarantee.

---

## Use It Before You Push, and in CI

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

The report appears in the job summary. 

---

## Online demo

https://pre-break-navy.vercel.app shows the ShopSphere demo project. There, the engine runs as a Vercel function (`frontend/api/engine.py`), which the build packs together with the website. Your own projects need an account, or the full version below.

The build tries the demo first, so a broken engine never replaces the working one. `.github/workflows/live.yml` uses the live demo every hour and opens an issue if it is down.

---

### Accounts online

The accounts service runs on Render and the database on Neon. Both have a free plan. Imported code is kept in the database.

1. On Vercel, open the project, then **Storage**, and connect a Neon database. This sets `DATABASE_URL`.
2. Open https://render.com/deploy?repo=https://github.com/sunnyvayineni/PreBreak_ and paste the same `DATABASE_URL`. `render.yaml` holds the other settings.
3. On Vercel, under **Settings, Environment Variables**, set `BACKEND_API_URL` to the address of that service. Then redeploy.

Both services make the key for logins from the database password, unless `JWT_SECRET` is set on both.

Until step 3 is done, the website offers the demo only. The free service on Render sleeps when nobody uses it, so the first sign-in after a while takes a minute or two.

---

## Built with

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS, React Flow
- **Backend**: Java 17, Spring Boot 3, PostgreSQL. Accounts and project records.
- **Analysis engine**: Python 3.13, FastAPI, NetworkX. Reads the code and builds the dependency graph.

See [ARCHITECTURE.md](ARCHITECTURE.md) for how they work together.

---

## Quick Start (Docker Compose)

```bash
./start.sh          # Docker: builds and starts everything, and creates .env with a private JWT secret
./start.sh local    # without Docker: needs Python 3.13, Java 17, Maven and Node 22
```

- App: http://localhost:3000
- Backend API: http://localhost:8080/api
- Analysis engine: http://localhost:8000/docs

The ShopSphere demo is open to everyone. Sign up to import your own projects; only your account can see them.

### Share it with others

```bash
./start.sh share                     # prints a temporary public address, no account needed
./start.sh share friend@example.com  # only this person can open it
./start.sh unshare                   # takes it offline
```

The address comes from a free [Cloudflare quick tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). It works while your computer is on, and changes every time. Without `share`, only your own computer can reach PreBreak.

### "Continue with Google"

```bash
./start.sh google   # shows what to create at Google, and saves the client ID and secret in .env
./start.sh          # restart to use them
```

Until this is set up, the button is hidden. If someone already has a password account with the same email address, they enter that password once to connect the two.

### "Forgot password" emails

```bash
./start.sh email    # asks for Gmail or Resend, and saves the settings in .env
./start.sh          # restart to use them
```

Until this is set up, the sign-in page does not offer a password reset. For Gmail you need 2-Step Verification and an [app password](https://myaccount.google.com/apppasswords), not your normal password. When you put PreBreak online, set `APP_URL` in `.env` to its address, because the links in the emails start with it.

---

## Demo Project Included: ShopSphere

PreBreak includes a controlled multi-tier e-commerce sample codebase located in `/demo-project` (`ShopSphere`) with realistic cross-layer dependencies (React -> Spring Boot -> PostgreSQL) to demonstrate instant change impact analysis on `OrderService.java`.

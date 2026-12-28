#!/bin/bash
set -e

echo "=========================================================="
echo "   🚀 DevPilot — Launching Enterprise Platform Services"
echo "=========================================================="
echo "Platform Stack: Next.js 14 | Spring Boot 3.3 | FastAPI | PostgreSQL 16"
echo ""

MODE="${1:-docker}"
cd "$(dirname "$0")"

# The secret that signs logins must not be the one published in the repository
DEFAULT_SECRET="404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970"
[ -f .env ] || cp .env.example .env
if grep -q "^JWT_SECRET=$DEFAULT_SECRET" .env; then
    NEW_SECRET="$(openssl rand -hex 32)"
    sed "s/^JWT_SECRET=.*/JWT_SECRET=$NEW_SECRET/" .env > .env.tmp && cat .env.tmp > .env && rm .env.tmp
    echo "🔑 Generated a private JWT_SECRET in .env (everyone has to sign in again)"
fi

if [ "$MODE" = "docker" ]; then
    echo "🐳 Mode: Docker Compose"
    if ! docker info > /dev/null 2>&1; then
        echo "⚠️  Docker daemon is not responding. Starting Docker Desktop..."
        open -a Docker || true
        echo "Waiting 10 seconds for Docker to initialize..."
        sleep 10
    fi

    echo "📦 Building & starting containers in background..."
    docker compose up --build -d

    echo ""
    echo "⏳ Checking service health..."
    sleep 5
    docker compose ps

    echo ""
    echo "=========================================================="
    echo "✅ DevPilot Platform is Online!"
    echo "=========================================================="
    echo "🌐 Frontend Dashboard:    http://localhost:3000"
    echo "☕ Backend API:          http://localhost:8080/api"
    echo "⚡ Analysis Service:     http://localhost:8000/docs"
    echo "=========================================================="

elif [ "$MODE" = "local" ]; then
    # Both services need the same secret. The rest of .env describes the Docker setup.
    for name in JWT_SECRET GEMINI_API_KEY GEMINI_MODEL; do
        export "$name=$(grep "^$name=" .env | tail -1 | cut -d= -f2-)"
    done
    echo "💻 Mode: Native Local Development (Zero Containers)"
    echo "Starting Analysis Service (Python FastAPI) on port 8000..."
    (cd analysis-service && python3 -m uvicorn main:app --host 0.0.0.0 --port 8000) &
    PID_FASTAPI=$!

    echo "Starting Spring Boot Backend (H2 In-Memory) on port 8080..."
    (cd backend && mvn spring-boot:run -Dspring-boot.run.profiles=dev) &
    PID_BACKEND=$!

    echo "Starting Next.js Frontend on port 3000..."
    (cd frontend && npm run dev) &
    PID_FRONTEND=$!

    trap "kill $PID_FASTAPI $PID_BACKEND $PID_FRONTEND" EXIT
    wait
else
    echo "Usage: ./start.sh [docker|local]"
    exit 1
fi

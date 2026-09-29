#!/bin/bash
set -e

echo "=========================================================="
echo "   🚀 DevPilot — Launching Enterprise Platform Services"
echo "=========================================================="
echo "Platform Stack: Next.js 14 | Spring Boot 3.3 | FastAPI | PostgreSQL 16"
echo ""

MODE="${1:-docker}"

if [ "$MODE" = "docker" ]; then
    echo "🐳 Mode: Docker Compose"
    if ! docker info > /dev/null 2>&1; then
        echo "⚠️  Docker daemon is not responding. Starting Docker Desktop..."
        open -a Docker || true
        echo "Waiting 10 seconds for Docker to initialize..."
        sleep 10
    fi

    echo "📦 Building & starting containers in background..."
    docker compose up -d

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

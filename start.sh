#!/bin/bash
set -e

echo "=========================================================="
echo "   PreBreak"
echo "=========================================================="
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

# Replaces a setting in .env, or adds it
save() {
    (umask 077; : > .env.tmp)
    grep -v "^$1=" .env > .env.tmp || true
    printf '%s=%s\n' "$1" "$2" >> .env.tmp
    cat .env.tmp > .env && rm .env.tmp
}

if [ "$MODE" = "email" ]; then
    echo "Set up the emails for \"forgot password\""
    echo "  1) Gmail   needs an app password: https://myaccount.google.com/apppasswords"
    echo "  2) Resend  needs an API key and a domain you verified: https://resend.com"
    echo "  3) Turn emails off"
    read -r -p "Choose 1, 2 or 3: " CHOICE
    case "$CHOICE" in
        1)
            read -r -p "Your Gmail address: " FROM
            read -r -s -p "App password (16 letters, stays hidden): " SECRET; echo
            HOST=smtp.gmail.com; LOGIN="$FROM"; SECRET="${SECRET// /}" ;;
        2)
            read -r -p "Send from (an address at your domain): " FROM
            read -r -s -p "API key (starts with re_, stays hidden): " SECRET; echo
            HOST=smtp.resend.com; LOGIN=resend ;;
        3) HOST=""; LOGIN=""; SECRET=""; FROM="" ;;
        *) echo "Please choose 1, 2 or 3."; exit 1 ;;
    esac
    if [ "$CHOICE" != 3 ] && { [[ "$FROM" != *@*.* ]] || [ -z "$SECRET" ]; }; then
        echo "Nothing was saved: an email address and a password or key are needed."
        exit 1
    fi
    if [[ "$SECRET$FROM" =~ [^A-Za-z0-9@._+-] ]]; then
        echo "Nothing was saved: the address or password contains characters that do not belong there."
        exit 1
    fi
    if [ -n "$HOST" ]; then
        echo "Sending a test email to $FROM ..."
        # The password goes in through a pipe, so it does not show up in the list of running programs
        if ! printf 'user = "%s:%s"\n' "$LOGIN" "$SECRET" | curl -sS --max-time 30 --ssl-reqd -K - "smtp://$HOST:587" \
            --mail-from "$FROM" --mail-rcpt "$FROM" \
            -T <(printf 'From: %s\r\nTo: %s\r\nSubject: PreBreak can send email\r\n\r\nThe setup worked.\r\n' "$FROM" "$FROM"); then
            echo "Nothing was saved: the test email could not be sent. Check the address and the password or key."
            exit 1
        fi
    fi
    save MAIL_HOST "$HOST"; save MAIL_PORT 587; save MAIL_USERNAME "$LOGIN"; save MAIL_PASSWORD "$SECRET"; save MAIL_FROM "$FROM"
    chmod 600 .env
    echo "✅ Saved in .env. Run ./start.sh to use it."

elif [ "$MODE" = "google" ]; then
    APP="$(grep "^APP_URL=" .env | tail -1 | cut -d= -f2- || true)"
    APP="${APP:-http://localhost:3000}"
    echo "Set up \"Continue with Google\""
    echo "  1. Open https://console.cloud.google.com/auth/clients and create a client of type \"Web application\"."
    echo "  2. Under \"Authorized redirect URIs\" add exactly:  ${APP%/}/auth/google"
    echo "  3. Copy the client ID and the client secret to here."
    read -r -p "Client ID: " CLIENT
    read -r -s -p "Client secret (stays hidden): " SECRET; echo
    CLIENT="${CLIENT// /}"; SECRET="${SECRET// /}"
    if [[ ! "$CLIENT" =~ ^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$ ]] || [[ ! "$SECRET" =~ ^[A-Za-z0-9_-]+$ ]]; then
        echo "Nothing was saved. The client ID ends in .apps.googleusercontent.com, and the secret has only letters, digits, - and _."
        exit 1
    fi
    # Google checks the ID and secret first, before it refuses this made-up code
    ANSWER="$(printf 'data = "client_id=%s&client_secret=%s&code=test&grant_type=authorization_code&redirect_uri=%s"\n' "$CLIENT" "$SECRET" "${APP%/}/auth/google" \
        | curl -s --max-time 20 -K - https://oauth2.googleapis.com/token || true)"
    if [[ "$ANSWER" == *invalid_client* ]]; then
        echo "Nothing was saved: Google does not know this client ID and secret. Copy both again."
        exit 1
    fi
    save GOOGLE_CLIENT_ID "$CLIENT"; save GOOGLE_CLIENT_SECRET "$SECRET"
    chmod 600 .env
    echo "✅ Saved in .env. Run ./start.sh to use it."

elif [ "$MODE" = "docker" ]; then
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
    echo "✅ PreBreak is starting. The first start can take a minute."
    echo "=========================================================="
    echo "🌐 Frontend Dashboard:    http://localhost:3000"
    echo "☕ Backend API:          http://localhost:8080/api"
    echo "⚡ Analysis Service:     http://localhost:8000/docs"
    echo "=========================================================="

elif [ "$MODE" = "share" ]; then
    shift
    MAILS=()
    for MAIL in "$@"; do
        [[ "$MAIL" == ?*@?*.?* ]] || { echo "This is not an email address: $MAIL"; exit 1; }
        MAILS+=(--allowed-mail "$MAIL")
    done
    docker info > /dev/null 2>&1 || { echo "Start Docker Desktop first, then run this again."; exit 1; }
    echo "Starting PreBreak ..."
    docker compose up --build -d
    PORT="$(grep "^FRONTEND_PORT=" .env | tail -1 | cut -d= -f2- || true)"
    for _ in $(seq 60); do
        curl -fs -o /dev/null "http://localhost:${PORT:-3000}/api/backend/auth/options" && READY=1 && break
        sleep 2
    done
    [ -n "$READY" ] || { echo "PreBreak did not start. See: docker compose logs backend"; exit 1; }

    echo "Getting a public address from Cloudflare ..."
    docker rm -f prebreak-share > /dev/null 2>&1 || true
    docker compose --profile share pull -q share
    docker compose --profile share run -d --no-deps --name prebreak-share share \
        tunnel --no-autoupdate --url http://frontend:3000 "${MAILS[@]}" > /dev/null
    for _ in $(seq 30); do
        ADDRESS="$(docker logs prebreak-share 2>&1 | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | grep -v '//api\.' | head -1 || true)"
        [ -z "$ADDRESS" ] || break
        sleep 1
    done
    if [ -z "$ADDRESS" ]; then
        docker logs --tail 5 prebreak-share
        docker rm -f prebreak-share > /dev/null
        echo "Cloudflare gave no address. Check your internet connection and try again."
        exit 1
    fi
    echo ""
    echo "✅ PreBreak is online:  $ADDRESS"
    [ $# -eq 0 ] && echo "   Anyone with this address can open it and create an account." || echo "   Only these people can open it: $*"
    echo "   It can take a minute until the address works."
    echo "   It works while this computer is on and awake. A new start gives a new address."
    echo "   To take it offline:  ./start.sh unshare"

elif [ "$MODE" = "unshare" ]; then
    docker rm -f prebreak-share > /dev/null 2>&1 || true
    echo "PreBreak is offline for others. You can still use it at http://localhost:3000"

elif [ "$MODE" = "local" ]; then
    # Both services need the same secret. The rest of .env describes the Docker setup.
    for name in JWT_SECRET GEMINI_API_KEY GEMINI_MODEL APP_URL MAIL_HOST MAIL_PORT MAIL_USERNAME MAIL_PASSWORD MAIL_FROM GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET; do
        value="$(grep "^$name=" .env | tail -1 | cut -d= -f2- || true)"
        [ -z "$value" ] || export "$name=$value"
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
    echo "Usage: ./start.sh [docker|local|share|unshare|email|google]"
    exit 1
fi

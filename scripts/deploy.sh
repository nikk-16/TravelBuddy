#!/bin/bash
# TravelBuddy Production Deploy Script
# Usage: ./scripts/deploy.sh [--no-build]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
INFRA_DIR="$PROJECT_ROOT/infra"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log()     { echo -e "${BLUE}[TravelBuddy]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }
warn()    { echo -e "${YELLOW}[!]${NC} $1"; }
error()   { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# Check .env exists
if [ ! -f "$PROJECT_ROOT/.env" ]; then
  error ".env file not found! Copy .env.example to .env and fill in values."
fi

# Validate required env vars
source "$PROJECT_ROOT/.env"
required_vars=("ANTHROPIC_API_KEY" "AMADEUS_CLIENT_ID" "AMADEUS_CLIENT_SECRET" "MYSQL_PASSWORD" "JWT_SECRET")
for var in "${required_vars[@]}"; do
  if [ -z "${!var:-}" ]; then
    error "Required env var $var is not set in .env"
  fi
done

log "Starting TravelBuddy deployment..."
cd "$INFRA_DIR"

NO_BUILD=${1:-""}

if [ "$NO_BUILD" != "--no-build" ]; then
  log "Building Docker images..."
  docker compose build --no-cache
  success "Docker images built"
else
  warn "Skipping build (--no-build flag set)"
fi

log "Starting services..."
docker compose up -d

log "Waiting for services to be healthy..."
max_wait=180
waited=0
while [ $waited -lt $max_wait ]; do
  if docker compose ps | grep -q "unhealthy\|Exit"; then
    error "One or more services failed to start. Run: docker compose logs"
  fi
  all_healthy=true
  for svc in mysql redis agents backend frontend; do
    status=$(docker compose ps --status running "$svc" 2>/dev/null | grep "$svc" | head -1)
    if [ -z "$status" ]; then
      all_healthy=false
    fi
  done
  if $all_healthy; then
    break
  fi
  sleep 5
  waited=$((waited + 5))
  log "Waiting... ($waited/${max_wait}s)"
done

if [ $waited -ge $max_wait ]; then
  error "Services did not become healthy in time. Check logs: docker compose logs"
fi

success "All services are running!"
echo ""
echo "  Frontend:  http://localhost:3000"
echo "  Backend:   http://localhost:8080"
echo "  Agents:    http://localhost:8001"
echo "  Health:    http://localhost:8080/health"
echo ""
log "Deploy complete!"

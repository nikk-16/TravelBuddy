#!/bin/bash
# Start TravelBuddy in development mode
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
INFRA_DIR="$PROJECT_ROOT/infra"

if [ ! -f "$PROJECT_ROOT/.env" ]; then
  echo "Creating .env from .env.example..."
  cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
  echo "Please fill in your API keys in .env and run this script again."
  exit 1
fi

cd "$INFRA_DIR"

echo "Starting TravelBuddy development environment..."
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build

echo "Development environment stopped."

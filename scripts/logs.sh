#!/bin/bash
# View logs for TravelBuddy services
# Usage: ./scripts/logs.sh [service] [--follow]
# Services: mysql, redis, agents, backend, frontend, nginx

SERVICE=${1:-""}
FOLLOW=${2:-""}

cd "$(dirname "${BASH_SOURCE[0]}")/../infra"

if [ "$FOLLOW" = "--follow" ] || [ "$SERVICE" = "--follow" ]; then
  FOLLOW_FLAG="-f"
else
  FOLLOW_FLAG="--tail=100"
fi

if [ -z "$SERVICE" ] || [ "$SERVICE" = "--follow" ]; then
  docker compose logs $FOLLOW_FLAG
else
  docker compose logs $FOLLOW_FLAG "$SERVICE"
fi

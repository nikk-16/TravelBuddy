#!/bin/bash
# Check health of all TravelBuddy services

echo "TravelBuddy Health Check -- $(date)"
echo "========================================"

check_service() {
  local name=$1
  local url=$2
  if curl -sf "$url" > /dev/null 2>&1; then
    echo "  [OK] $name is healthy"
  else
    echo "  [DOWN] $name is DOWN or unreachable at $url"
  fi
}

check_service "Frontend" "http://localhost:3000"
check_service "Backend"  "http://localhost:8080/health"
check_service "Agents"   "http://localhost:8001/health"
check_service "MySQL"    "http://localhost:8080/health"  # backend health includes DB check

# Docker container statuses
echo ""
echo "Container statuses:"
cd "$(dirname "${BASH_SOURCE[0]}")/../infra"
docker compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"

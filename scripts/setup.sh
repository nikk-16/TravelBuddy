#!/bin/bash
# First-time setup for TravelBuddy
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Setting up TravelBuddy..."

# Make all scripts executable
chmod +x "$PROJECT_ROOT/scripts/"*.sh

# Copy .env if not exists
if [ ! -f "$PROJECT_ROOT/.env" ]; then
  cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
  echo "Created .env from .env.example -- please fill in your API keys!"
fi

# Create backup directory
mkdir -p "$PROJECT_ROOT/backups"

echo ""
echo "Setup complete! Next steps:"
echo "1. Fill in your API keys in .env"
echo "2. Run: ./scripts/dev.sh    (for local development)"
echo "   Or:  ./scripts/deploy.sh (for production)"
echo ""
echo "Required API keys:"
echo "  - ANTHROPIC_API_KEY (console.anthropic.com)"
echo "  - AMADEUS_CLIENT_ID + AMADEUS_CLIENT_SECRET (developers.amadeus.com)"
echo "  - RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET (dashboard.razorpay.com)"

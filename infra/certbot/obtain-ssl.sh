#!/bin/bash
# Obtain SSL certificates using Let's Encrypt
# Run this ONCE before starting the production stack with SSL
# Usage: ./obtain-ssl.sh yourdomain.com your@email.com

set -e

DOMAIN=${1:-"yourdomain.com"}
EMAIL=${2:-"admin@yourdomain.com"}

echo "Obtaining SSL certificate for $DOMAIN..."

# Start nginx with HTTP-only config first
docker run --rm \
  -v "$(pwd)/certbot/conf:/etc/letsencrypt" \
  -v "$(pwd)/certbot/www:/var/www/certbot" \
  -p 80:80 \
  nginx:alpine \
  nginx -g "daemon off;" &

NGINX_PID=$!
sleep 2

# Obtain certificate
docker run --rm \
  -v "$(pwd)/certbot/conf:/etc/letsencrypt" \
  -v "$(pwd)/certbot/www:/var/www/certbot" \
  certbot/certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  --email "$EMAIL" \
  --agree-tos \
  --no-eff-email \
  -d "$DOMAIN" \
  -d "www.$DOMAIN"

kill $NGINX_PID || true

echo "SSL certificate obtained for $DOMAIN!"
echo "Now update infra/nginx/conf.d/travelbuddy.conf with your domain and run:"
echo "  docker compose up -d"

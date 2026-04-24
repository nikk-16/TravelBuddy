#!/bin/bash
# Renew SSL certificates (run via cron: 0 12 * * * /opt/travelbuddy/infra/certbot/renew-ssl.sh)
set -e
cd "$(dirname "$0")/../.."
docker run --rm \
  -v "$(pwd)/infra/certbot/conf:/etc/letsencrypt" \
  -v "$(pwd)/infra/certbot/www:/var/www/certbot" \
  certbot/certbot renew --quiet
docker exec tb_nginx nginx -s reload
echo "SSL renewed: $(date)"

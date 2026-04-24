# TravelBuddy — Deployment Guide

This guide covers everything from first-time local setup to running a production instance on a VPS with SSL.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [API Key Registration](#2-api-key-registration)
3. [Local Development Setup](#3-local-development-setup)
4. [Production Deployment (Ubuntu 22.04 VPS)](#4-production-deployment-ubuntu-2204-vps)
5. [SSL Setup with Let's Encrypt](#5-ssl-setup-with-lets-encrypt)
6. [CI/CD with GitHub Actions](#6-cicd-with-github-actions)
7. [Monitoring](#7-monitoring)
8. [Backups](#8-backups)
9. [Troubleshooting](#9-troubleshooting)

---

## 1. Prerequisites

### Local Development

| Tool | Minimum Version | Install |
|------|----------------|---------|
| Docker Desktop | 24.x | https://docs.docker.com/get-docker/ |
| Docker Compose | v2.x (bundled with Docker Desktop) | included |
| Git | 2.x | https://git-scm.com/ |

> Docker Compose v2 is required. Commands use `docker compose` (with a space), not `docker-compose`.

### Production Server

- Ubuntu 22.04 LTS (recommended), 2 vCPU / 4 GB RAM minimum
- A domain name pointed at your server's IP (A record)
- Ports 80 and 443 open in your firewall

---

## 2. API Key Registration

Obtain these keys before running the application. Free tiers are sufficient for development.

### Required

**Anthropic (Claude AI)**
- URL: https://console.anthropic.com/
- Steps: Sign up > API Keys > Create Key
- Env var: `ANTHROPIC_API_KEY`

**RapidAPI — Skyscanner + Booking.com (flights & hotels)**
- URL: https://rapidapi.com
- Steps: Sign up > subscribe to "Sky Scrapper" (Skyscanner) + "Booking.com by tipsters"
- Both APIs use the same single key
- Skyscanner covers IndiGo, Air India, SpiceJet, Akasa Air + all global carriers
- Booking.com: real hotel inventory with prices, photos, and direct booking links
- Env var: `RAPIDAPI_KEY`

**Razorpay (payments)**
- URL: https://dashboard.razorpay.com/
- Steps: Sign up > Settings > API Keys > Generate Test Key
- Use `rzp_test_` keys for development, `rzp_live_` for production
- For webhooks: Settings > Webhooks > Add New Webhook, set secret
- Env vars: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

### Optional

**Google Cloud Platform (maps, places)**
- URL: https://console.cloud.google.com/
- Steps: Create project > APIs & Services > Enable APIs:
  - Maps JavaScript API
  - Places API
  - Directions API
  - Geocoding API
- Create credentials > API Key > restrict to your domain in production
- $200/month free credit covers most development use
- Env vars: `GOOGLE_MAPS_API_KEY`, `GOOGLE_PLACES_API_KEY`

**Tavily (web search)**
- URL: https://app.tavily.com/
- Free tier: 1,000 requests/month
- Env var: `TAVILY_API_KEY`

**Google Cloud Platform (maps, places, attractions)**
- Attractions are sourced from Google Places API — no separate booking API needed

---

## 3. Local Development Setup

### Step 1 — Clone and configure

```bash
git clone https://github.com/youruser/travelbuddy.git
cd travelbuddy
```

Run first-time setup (makes scripts executable, creates .env):

```bash
bash scripts/setup.sh
```

Edit `.env` with your API keys:

```bash
# On Linux/macOS
nano .env

# On Windows (PowerShell)
notepad .env
```

At minimum, set:
```
ANTHROPIC_API_KEY=sk-ant-...
TEQUILA_API_KEY=...
RAPIDAPI_KEY=...
MYSQL_PASSWORD=a_strong_local_password
JWT_SECRET=at-least-32-random-characters-here!
```

### Step 2 — Start the development stack

```bash
./scripts/dev.sh
```

This runs `docker compose -f infra/docker-compose.yml -f infra/docker-compose.dev.yml up --build`.

The dev override enables:
- Hot reload for the Python agents (uvicorn --reload)
- DEBUG log level for agents and backend
- Source code volume-mounted into the agents container

### Step 3 — Verify services are up

```bash
./scripts/health-check.sh
```

Or check manually:

```bash
curl http://localhost:8080/health   # Backend
curl http://localhost:8001/health   # Agents
curl http://localhost:3000          # Frontend
```

### Service URLs (local)

| Service | URL |
|---------|-----|
| Frontend (Next.js) | http://localhost:3000 |
| Backend (Spring Boot) | http://localhost:8080 |
| Agents (FastAPI) | http://localhost:8001 |
| MySQL | localhost:3306 |
| Redis | localhost:6379 |

### Connect to MySQL locally

```bash
docker exec -it tb_mysql mysql -u tb_user -p travelbuddy
# Enter password from MYSQL_PASSWORD in .env
```

### View logs

```bash
# All services
./scripts/logs.sh

# Specific service with follow
./scripts/logs.sh backend --follow
./scripts/logs.sh agents --follow

# Or directly
docker compose -f infra/docker-compose.yml logs -f backend
```

### Stop all services

```bash
cd infra && docker compose down
```

To also remove volumes (wipes the database):

```bash
cd infra && docker compose down -v
```

---

## 4. Production Deployment (Ubuntu 22.04 VPS)

### Step 1 — Provision and secure the server

```bash
# SSH in as root
ssh root@YOUR_SERVER_IP

# Create a deploy user
adduser deploy
usermod -aG sudo deploy
usermod -aG docker deploy

# Copy your SSH key
mkdir -p /home/deploy/.ssh
cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

# Basic firewall
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

### Step 2 — Install Docker

```bash
# Switch to deploy user
su - deploy

# Install Docker
curl -fsSL https://get.docker.com | sudo bash
sudo usermod -aG docker $USER
newgrp docker

# Verify
docker --version
docker compose version
```

### Step 3 — Clone the repository

```bash
sudo mkdir -p /opt/travelbuddy
sudo chown deploy:deploy /opt/travelbuddy
cd /opt/travelbuddy
git clone https://github.com/youruser/travelbuddy.git .
```

### Step 4 — Configure environment

```bash
cp .env.example .env
nano .env
```

For production, set strong values for:
- `MYSQL_ROOT_PASSWORD` — unique random password
- `MYSQL_PASSWORD` — unique random password
- `JWT_SECRET` — 64+ random characters (use `openssl rand -hex 32`)
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — live keys (start with `rzp_live_`)
- `DOMAIN` — your actual domain, e.g. `travelbuddy.example.com`
- `NEXT_PUBLIC_API_URL` — `https://travelbuddy.example.com`
- `LOG_LEVEL=INFO`
- `JPA_DDL_AUTO=update` (use `validate` after first deployment)

Generate a strong JWT secret:
```bash
openssl rand -hex 32
```

### Step 5 — Set up SSL (see Section 5 below), then deploy

```bash
bash scripts/setup.sh
./scripts/deploy.sh
```

The deploy script will:
1. Validate all required env vars are set
2. Build Docker images for all three services
3. Start the stack with `docker compose up -d`
4. Poll until all services report healthy
5. Print the live URLs

To redeploy without rebuilding (after `docker pull`):

```bash
./scripts/deploy.sh --no-build
```

### Step 6 — Verify production deployment

```bash
./scripts/health-check.sh

# Check all containers are running
cd infra && docker compose ps
```

---

## 5. SSL Setup with Let's Encrypt

SSL must be configured before the production Nginx config will work. Run this once on the server.

### Prerequisites

- Your domain DNS A record must point to the server IP
- Port 80 must be open (the ACME challenge uses it)

### Obtain certificates

```bash
cd /opt/travelbuddy/infra
bash certbot/obtain-ssl.sh travelbuddy.example.com admin@example.com
```

This script:
1. Temporarily starts a bare Nginx on port 80 to serve the ACME challenge
2. Runs certbot in a Docker container to obtain a certificate from Let's Encrypt
3. Saves the certificate to `infra/certbot/conf/`

### Set up automatic renewal

Add to crontab (runs daily at noon, renews if expiry is within 30 days):

```bash
crontab -e
```

Add this line:

```
0 12 * * * /opt/travelbuddy/infra/certbot/renew-ssl.sh >> /var/log/travelbuddy-ssl-renew.log 2>&1
```

### Manual renewal

```bash
bash /opt/travelbuddy/infra/certbot/renew-ssl.sh
```

### Switching nginx to production config

The `infra/nginx/conf.d/` directory contains two configs:
- `travelbuddy-dev.conf` — HTTP only, used for local dev
- `travelbuddy.conf` — HTTPS with SSL, used for production

For production: make sure only `travelbuddy.conf` is active. Remove or rename `travelbuddy-dev.conf` on the server:

```bash
mv infra/nginx/conf.d/travelbuddy-dev.conf infra/nginx/conf.d/travelbuddy-dev.conf.disabled
```

Then restart nginx:

```bash
docker exec tb_nginx nginx -s reload
```

---

## 6. CI/CD with GitHub Actions

The pipeline at `.github/workflows/ci.yml` runs on every push and pull request.

### Pipeline stages

| Stage | Trigger | What it does |
|-------|---------|--------------|
| `test-agents` | all pushes/PRs | pytest + ruff lint |
| `build-backend` | all pushes/PRs | mvn package, uploads JAR artifact |
| `build-frontend` | all pushes/PRs | npm ci + npm run build |
| `docker-build-push` | push to `main` only | builds and pushes all 3 images to Docker Hub |
| `deploy` | push to `main` only | SSH into production, pulls and restarts stack |

### Required GitHub Secrets

Go to your repo > Settings > Secrets and variables > Actions > New repository secret.

| Secret | Description |
|--------|-------------|
| `DOCKER_USERNAME` | Your Docker Hub username |
| `DOCKER_PASSWORD` | Your Docker Hub access token (not password) |
| `PROD_HOST` | Production server IP or hostname |
| `PROD_USER` | SSH user on the production server (e.g. `deploy`) |
| `PROD_SSH_KEY` | Private SSH key for the production server |

### Generate Docker Hub access token

Docker Hub > Account Settings > Security > New Access Token > copy it.

### Generate SSH key for CI

```bash
# On your local machine
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/travelbuddy_deploy -N ""

# Add public key to server
ssh-copy-id -i ~/.ssh/travelbuddy_deploy.pub deploy@YOUR_SERVER_IP

# Copy private key content into PROD_SSH_KEY secret
cat ~/.ssh/travelbuddy_deploy
```

---

## 7. Monitoring

### Container health

```bash
# Live status
cd /opt/travelbuddy/infra && docker compose ps

# Resource usage
docker stats

# Full health check
/opt/travelbuddy/scripts/health-check.sh
```

### Application logs

```bash
# All services (last 100 lines)
/opt/travelbuddy/scripts/logs.sh

# Follow a specific service
/opt/travelbuddy/scripts/logs.sh backend --follow
/opt/travelbuddy/scripts/logs.sh agents --follow
/opt/travelbuddy/scripts/logs.sh mysql --follow

# Nginx access log
docker exec tb_nginx tail -f /var/log/nginx/access.log
```

### Nginx logs

```bash
docker exec tb_nginx tail -f /var/log/nginx/error.log
docker exec tb_nginx tail -f /var/log/nginx/access.log
```

### Database monitoring

```bash
# Check MySQL is responsive
docker exec tb_mysql mysqladmin -u tb_user -p status

# Show running queries
docker exec -it tb_mysql mysql -u tb_user -p -e "SHOW PROCESSLIST;"

# Show table sizes
docker exec -it tb_mysql mysql -u tb_user -p travelbuddy \
  -e "SELECT table_name, ROUND((data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)' FROM information_schema.tables WHERE table_schema = 'travelbuddy' ORDER BY (data_length + index_length) DESC;"
```

### Redis monitoring

```bash
# Check Redis info
docker exec tb_redis redis-cli INFO server

# Monitor live commands
docker exec tb_redis redis-cli MONITOR

# Memory usage
docker exec tb_redis redis-cli INFO memory | grep used_memory_human
```

---

## 8. Backups

### Automated daily backup

```bash
crontab -e
```

Add:
```
0 2 * * * /opt/travelbuddy/scripts/backup.sh >> /var/log/travelbuddy-backup.log 2>&1
```

Backups are saved to `/opt/travelbuddy/backups/` as gzipped SQL dumps, named `travelbuddy_YYYYMMDD_HHMMSS.sql.gz`. The script automatically deletes backups older than 7 days.

### Manual backup

```bash
/opt/travelbuddy/scripts/backup.sh
```

### Restore from backup

```bash
/opt/travelbuddy/scripts/restore.sh /opt/travelbuddy/backups/travelbuddy_20260101_020000.sql.gz
```

You will be prompted to confirm before anything is overwritten.

### Backup to remote storage (optional)

After the backup script runs, you can rsync to another server or upload to S3:

```bash
# Add to end of backup.sh, or as a separate cron job
aws s3 cp "$BACKUP_FILE" s3://your-bucket/travelbuddy-backups/
# or
rsync -avz /opt/travelbuddy/backups/ backup-server:/backups/travelbuddy/
```

---

## 9. Troubleshooting

### Services fail to start

```bash
cd /opt/travelbuddy/infra
docker compose ps          # see which container is unhealthy
docker compose logs mysql  # inspect specific service
docker compose logs backend
```

**MySQL won't start**
- Check `MYSQL_ROOT_PASSWORD` and `MYSQL_PASSWORD` are set in `.env`
- Check disk space: `df -h`
- Inspect: `docker compose logs mysql`

**Backend won't connect to MySQL**
- Wait — MySQL takes 30–60 seconds to initialize on first run
- Verify `SPRING_DATASOURCE_URL` includes `travelbuddy` as the database name
- Verify `MYSQL_PASSWORD` matches `SPRING_DATASOURCE_PASSWORD`

**Agents container exits immediately**
- Check `ANTHROPIC_API_KEY` is set: `grep ANTHROPIC .env`
- Inspect logs: `docker compose logs agents`
- Verify the `agents/Dockerfile` exists

### SSL / Nginx issues

**502 Bad Gateway**
- A backend service is not running: `docker compose ps`
- Check the upstream name in nginx.conf matches the service name in docker-compose.yml

**SSL certificate not found**
- Run `infra/certbot/obtain-ssl.sh` first
- Make sure the `infra/certbot/conf` volume is mounted correctly

**Mixed content warnings in browser**
- Set `NEXT_PUBLIC_API_URL=https://yourdomain.com` in `.env` (not http)
- Rebuild the frontend: `docker compose build frontend && docker compose up -d frontend`

### Environment issues

**"Required env var X is not set"**
- Open `.env` and add the missing variable
- All required vars: `ANTHROPIC_API_KEY`, `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, `MYSQL_PASSWORD`, `JWT_SECRET`

**Changes to .env not picked up**
- Restart the affected service: `docker compose restart backend`
- Or rebuild: `docker compose up -d --force-recreate backend`

### Database issues

**Reset and start fresh (destroys all data)**
```bash
cd infra
docker compose down -v   # removes volumes
docker compose up -d
```

**Access MySQL directly**
```bash
docker exec -it tb_mysql mysql -u tb_user -p travelbuddy
```

**Run a migration manually**
```bash
docker exec -it tb_mysql mysql -u tb_user -p travelbuddy < /path/to/migration.sql
```

### Performance

**High memory usage**
- Redis is capped at 256 MB (`--maxmemory 256mb` in docker-compose.yml)
- MySQL: add `--innodb-buffer-pool-size=512M` to the `command:` in docker-compose.yml for a 4 GB server
- Check JVM heap: `docker exec tb_backend jcmd 1 VM.native_memory`

**Slow API responses**
- Check the agents container isn't hitting rate limits: `docker compose logs agents`
- Review Nginx rate limit settings in `infra/nginx/nginx.conf` (adjust `rate=30r/m` if needed)

### Useful one-liners

```bash
# Restart one service without downtime
docker compose -f infra/docker-compose.yml restart backend

# Force recreate a single service
docker compose -f infra/docker-compose.yml up -d --force-recreate frontend

# Pull latest images and redeploy (CI/CD manual trigger)
cd infra && docker compose pull && docker compose up -d

# Clean up stopped containers and dangling images
docker system prune -f

# Check open ports on the server
ss -tlnp | grep -E '80|443|8080|8001|3000|3306|6379'

# Tail all logs in real time
cd infra && docker compose logs -f

# Show disk usage by Docker
docker system df
```

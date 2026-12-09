# WorkSphere Production Deployment & Operations Guide (Assessment 14)

## 1. Network & Reverse Proxy (HTTPS)

PostgreSQL and Redis bind exclusively to the internal Docker bridge network (`internal: true` in `docker-compose.yml`) and are never exposed publicly. Only the reverse proxy (Nginx/Caddy) terminates TLS on ports `80`/`443` and forwards traffic to `web:3000` and `api:4000`.

Example Nginx configuration:

```nginx
server {
    listen 443 ssl http2;
    server_name app.worksphere.example.com;

    ssl_certificate     /etc/letsencrypt/live/app.worksphere.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.worksphere.example.com/privkey.pem;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

## 2. Secrets Management

- Never commit `.env`, `.env.staging`, or `.env.production` files.
- Use `.env.example`, `.env.staging.example`, and `.env.production.example` as templates.
- In production/CI, inject `SESSION_SECRET`, `JWT_ACCESS_SECRET`, `WEBHOOK_SIGNING_SECRET`, `ANALYTICS_SERVICE_TOKEN`, and `POSTGRES_PASSWORD` via GitHub Actions Secrets or a cloud secret manager.

## 3. Backup & Restore Verification

Run automated PostgreSQL backups and verify restore integrity in an isolated database:

```bash
# 1. Create compressed backup
docker compose exec -T postgres pg_dump -U worksphere -Fc worksphere > backup_$(date +%F).dump

# 2. Restore into verification database
docker compose exec -T postgres createdb -U worksphere worksphere_verify
docker compose exec -T postgres pg_restore -U worksphere -d worksphere_verify < backup_$(date +%F).dump

# 3. Verify row counts
docker compose exec -T postgres psql -U worksphere -d worksphere_verify -c "SELECT count(*) FROM organizations; SELECT count(*) FROM tasks;"
```

## 4. Health Checks & Monitoring

- **Web**: `GET /api/health`
- **Core API**: `GET /health` (liveness), `GET /ready` (PostgreSQL connectivity), `GET /metrics` (request counts & latency)
- **Analytics Service**: `GET /health`, `GET /ready`

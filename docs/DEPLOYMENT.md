# SecureVision AI - Deployment Guide

## Production Checklist

1. Change `JWT_SECRET` and `JWT_REFRESH_SECRET` in environment
2. Set `COOKIE_SECURE=true` when using HTTPS
3. Configure SMTP for password reset emails
4. Use MongoDB replica set for production
5. Enable TLS certificates in Nginx (`docker/ssl/`)

## Environment Variables

### Backend

| Variable | Description |
|----------|-------------|
| MONGODB_URI | MongoDB connection string |
| JWT_SECRET | Access token signing key |
| FRONTEND_URL | CORS allowed origin |
| AI_ENGINE_URL | Python AI service URL |

### Frontend

| Variable | Description |
|----------|-------------|
| VITE_API_URL | API base URL (production) |
| VITE_SOCKET_URL | Socket.IO URL |

## Docker Compose

```bash
cd docker
export JWT_SECRET=$(openssl rand -hex 32)
export JWT_REFRESH_SECRET=$(openssl rand -hex 32)
docker compose up -d --build
```

## Manual Deployment

### Nginx Reverse Proxy

Use `docker/nginx.conf` as reference. Key routes:

- `/api/*` → Backend :5000
- `/socket.io/*` → Backend (WebSocket upgrade)
- `/` → Frontend static files
- `/ai/*` → AI Engine :8000

### Health Checks

- Backend: `GET /api/health`
- AI Engine: `GET /api/health`

## Scaling

- Backend: Horizontal scaling behind load balancer with sticky sessions for Socket.IO
- AI Engine: Stateless; scale independently
- MongoDB: Use Atlas or replica set

## Monitoring

Logs written to `logs/` directory:

- `combined-*.log` - General application logs
- `security-*.log` - Security events
- `audit-*.log` - Audit trail

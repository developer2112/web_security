# SecureVision AI

Production-grade AI-powered web security monitoring and protection platform. Monitors application security, detects and blocks attacks, logs incidents, calculates security scores, and provides AI-driven recommendations.

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   React     │────▶│   Express   │────▶│  MongoDB    │
│  Dashboard  │     │   Backend   │     │             │
└─────────────┘     └──────┬──────┘     └─────────────┘
       │                   │
       │ Socket.IO         │ HTTP
       │                   ▼
       │            ┌─────────────┐
       └───────────▶│  FastAPI    │
                    │  AI Engine  │
                    └─────────────┘
```

## Project Structure

| Directory | Description |
|-----------|-------------|
| `backend/` | Node.js Express API, security engine, auth, Socket.IO |
| `frontend/` | React + Vite dashboard (RealCISO-style dark theme) |
| `ai-engine/` | Python FastAPI anomaly detection & risk scoring |
| `database/` | MongoDB schema documentation |
| `docker/` | Docker Compose & Nginx configs |
| `logs/` | Winston rotated logs |
| `reports/` | Generated PDF/CSV reports |
| `docs/` | Additional documentation |

## Quick Start (Development)

### Prerequisites

- Node.js 20+
- MongoDB 7+
- Python 3.12+ (for AI engine)

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

API: http://localhost:5000  
Swagger: http://localhost:5000/api-docs

### 2. AI Engine

```bash
cd ai-engine
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Dashboard: http://localhost:5173

### Default Login (after seed)

| Email | Password | Role |
|-------|----------|------|
| admin@securevision.ai | Admin@123456 | Super Admin |
| analyst@securevision.ai | Analyst@123 | Security Analyst |

## Security Features

- **XSS**: Pattern matching, DOMPurify sanitization, payload logging
- **SQL Injection**: Signature detection, request blocking
- **CSRF**: Token generation, validation, expiration
- **MITM**: HTTPS enforcement, HSTS, secure headers
- **Brute Force**: Rate limiting, account lockout, alerts
- **12 attack types** detected, blocked, logged with severity

## Docker Deployment

```bash
cd docker
docker compose up -d --build
```

- Frontend: http://localhost:8080
- Backend API: http://localhost:5000
- AI Engine: http://localhost:8000

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full guide.

## Testing

```bash
cd backend
npm test
npm run test:security
```

## License

MIT

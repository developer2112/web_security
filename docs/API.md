# SecureVision AI - API Overview

Full interactive documentation: `http://localhost:5000/api-docs` (Swagger UI)

## Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login (returns MFA challenge if enabled) |
| POST | `/api/auth/mfa/verify` | Verify MFA token |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password with token |
| GET | `/api/auth/me` | Current user profile |

## Dashboard

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/dashboard/overview` | Yes | Metrics, score, alerts |
| GET | `/api/dashboard/timeline` | Analyst+ | Security event timeline |
| GET | `/api/dashboard/activity-feed` | Yes | Activity feed |
| POST | `/api/dashboard/recalculate-score` | Admin | Force score recalculation |

## Security

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/security/logs` | Paginated security logs |
| GET | `/api/security/alerts` | Security alerts |
| PATCH | `/api/security/alerts/:id/resolve` | Resolve alert |

## Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reports/generate/:type` | Generate daily/weekly/monthly |
| GET | `/api/reports/:id/export/csv` | Export CSV |
| GET | `/api/reports/:id/export/pdf` | Export PDF |

## CSRF

Include `X-CSRF-Token` header on mutating requests. Fetch token from `GET /api/csrf-token`.

## AI Engine

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze/login-anomaly` | Impossible travel detection |
| POST | `/api/analyze/logs` | Log anomaly analysis |
| POST | `/api/analyze/risk-score` | Calculate risk score |
| POST | `/api/analyze/predict-attacks` | Attack probability |

# SecureVision AI - Database

MongoDB is used via Mongoose. Collections are created automatically on first write.

## Collections

| Collection | Model | Purpose |
|------------|-------|---------|
| users | User | Authentication, RBAC, MFA, risk scores |
| securitylogs | SecurityLog | Access, attack, audit, AI logs |
| alerts | Alert | Real-time security alerts |
| securityscores | SecurityScore | Historical security scores |
| reports | Report | Generated security reports |

## Indexes

Defined in model schemas:
- `users`: email, role, riskScore
- `securitylogs`: timestamp, category, attackType, severity
- `alerts`: createdAt, isRead + severity

## Seed

```bash
cd backend && npm run seed
```

Default accounts (change passwords in production):
- admin@securevision.ai / Admin@123456 (super_admin)
- secadmin@securevision.ai / SecAdmin@123 (security_admin)
- analyst@securevision.ai / Analyst@123 (security_analyst)

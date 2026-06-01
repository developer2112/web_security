import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/securevision',
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-jwt-secret-change-me',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  session: {
    timeoutMs: parseInt(process.env.SESSION_TIMEOUT_MS, 10) || 3600000,
  },
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 12,
  auth: {
    maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS, 10) || 5,
    lockoutDurationMs: parseInt(process.env.LOCKOUT_DURATION_MS, 10) || 900000,
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  aiEngineUrl: process.env.AI_ENGINE_URL || 'http://localhost:8000',
  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM || 'SecureVision AI <noreply@securevision.ai>',
  },
  cookies: {
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
  },
  roles: ['super_admin', 'security_admin', 'security_analyst', 'auditor', 'user'],
  roleHierarchy: {
    super_admin: 5,
    security_admin: 4,
    security_analyst: 3,
    auditor: 2,
    user: 1,
  },
};

export default config;

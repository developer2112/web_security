import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import config from './config/index.js';
import swaggerSpec from './config/swagger.js';
import authRoutes from './routes/auth.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import securityRoutes from './routes/security.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import blocksRoutes from './routes/blocks.routes.js';
import apiRoutes from './routes/api.routes.js';
import { generalLimiter, apiLimiter } from './middleware/rateLimiter.js';
import { threatDetection } from './middleware/threatDetection.js';
import { csrfProtection } from './middleware/csrf.js';
import { mitmProtection, secureHeaders } from './middleware/mitmProtection.js';
import { accessLogger, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(secureHeaders);
app.use(mitmProtection);
app.use(generalLimiter);
app.use(accessLogger);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/api/health', (req, res) => {
  res.json({ success: true, service: 'SecureVision AI Backend', version: '1.0.0', timestamp: new Date().toISOString() });
});

app.use('/api', apiRoutes);
app.use('/api/auth', authRoutes);

app.use(apiLimiter);
app.use(threatDetection);
app.use(csrfProtection);

app.use('/api/dashboard', dashboardRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/security/blocks', blocksRoutes);
app.use('/api/reports', reportsRoutes);

app.use(errorHandler);

export default app;

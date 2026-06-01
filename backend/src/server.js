import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB from './config/database.js';
import config from './config/index.js';
import logger from './utils/logger.js';
import { setSocketIO } from './services/alertService.js';
import { calculateSecurityScore } from './services/riskScoreService.js';

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: config.frontendUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

setSocketIO(io);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
  if (!token && config.env === 'production') {
    return next(new Error('Authentication required'));
  }
  next();
});

io.on('connection', (socket) => {
  logger.info(`Socket connected: ${socket.id}`);
  socket.join('security-dashboard');

  socket.on('subscribe:alerts', () => {
    socket.join('alerts');
  });

  socket.on('disconnect', () => {
    logger.debug(`Socket disconnected: ${socket.id}`);
  });
});

const startServer = async () => {
  await connectDB();

  server.listen(config.port, () => {
    logger.info(`SecureVision AI Backend running on port ${config.port}`);
    logger.info(`API Docs: http://localhost:${config.port}/api-docs`);
  });

  setInterval(async () => {
    try {
      const score = await calculateSecurityScore();
      io.to('security-dashboard').emit('security:score-update', {
        overallScore: score.overallScore,
        riskLevel: score.riskLevel,
        metrics: score.metrics,
        timestamp: score.createdAt,
      });
    } catch (err) {
      logger.error(`Score update failed: ${err.message}`);
    }
  }, 300000);
};

startServer().catch((err) => {
  logger.error(`Failed to start server: ${err.message}`);
  process.exit(1);
});

export { io };

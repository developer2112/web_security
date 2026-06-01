import swaggerJsdoc from 'swagger-jsdoc';
import config from '../config/index.js';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SecureVision AI API',
      version: '1.0.0',
      description: 'AI-Powered Web Security Monitoring and Protection Platform API',
      contact: { name: 'SecureVision AI', email: 'support@securevision.ai' },
    },
    servers: [
      { url: `http://localhost:${config.port}`, description: 'Development' },
      { url: 'https://api.securevision.ai', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        cookieAuth: { type: 'apiKey', in: 'cookie', name: 'accessToken' },
      },
    },
    security: [{ bearerAuth: [] }, { cookieAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Dashboard', description: 'Dashboard metrics' },
      { name: 'Security', description: 'Security logs and alerts' },
      { name: 'Reports', description: 'Security reports' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);
export default swaggerSpec;

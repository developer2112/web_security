import request from 'supertest';
import app from '../../src/app.js';

describe('Health Check', () => {
  it('should return healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('SecureVision AI Backend');
  });
});

describe('Auth Routes', () => {
  it('should reject login without credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });

  it('should reject invalid registration password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'test@example.com',
      password: 'weak',
      firstName: 'Test',
      lastName: 'User',
    });
    expect(res.status).toBe(400);
  });
});

describe('CSRF Token', () => {
  it('should provide CSRF token', async () => {
    const res = await request(app).get('/api/csrf-token');
    expect(res.status).toBe(200);
    expect(res.body.csrfToken).toBeDefined();
  });
});

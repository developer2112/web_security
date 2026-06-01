import { detectXSS, scanObjectForXSS } from '../../src/security/xssDetector.js';
import { detectSQLInjection, scanObjectForSQLi } from '../../src/security/sqlInjectionDetector.js';
import { scanRequest } from '../../src/security/securityEngine.js';

describe('XSS Detector', () => {
  it('should detect script tag payload', () => {
    const result = detectXSS('<script>alert(1)</script>');
    expect(result.detected).toBe(true);
  });

  it('should detect javascript: protocol', () => {
    const result = detectXSS('javascript:alert(1)');
    expect(result.detected).toBe(true);
  });

  it('should detect onerror handler', () => {
    const result = detectXSS('<img src=x onerror=alert(1)>');
    expect(result.detected).toBe(true);
  });

  it('should allow safe input', () => {
    const result = detectXSS('Hello World');
    expect(result.detected).toBe(false);
  });

  it('should scan nested objects', () => {
    const findings = scanObjectForXSS({ name: '<script>alert(1)</script>' });
    expect(findings.length).toBeGreaterThan(0);
  });
});

describe('SQL Injection Detector', () => {
  it('should detect OR 1=1', () => {
    const result = detectSQLInjection("' OR 1=1 --");
    expect(result.detected).toBe(true);
  });

  it('should detect UNION SELECT', () => {
    const result = detectSQLInjection('1 UNION SELECT * FROM users');
    expect(result.detected).toBe(true);
  });

  it('should detect DROP TABLE', () => {
    const result = detectSQLInjection('; DROP TABLE users');
    expect(result.detected).toBe(true);
  });

  it('should detect xp_cmdshell', () => {
    const result = detectSQLInjection('xp_cmdshell');
    expect(result.detected).toBe(true);
  });

  it('should allow safe input', () => {
    const result = detectSQLInjection('john.doe@example.com');
    expect(result.detected).toBe(false);
  });
});

describe('Security Engine', () => {
  it('should detect threats in request body', () => {
    const req = {
      method: 'POST',
      body: { search: '<script>alert(1)</script>' },
      query: {},
      params: {},
    };
    const threats = scanRequest(req);
    expect(threats.length).toBeGreaterThan(0);
    expect(threats[0].attackType).toBe('xss');
  });
});

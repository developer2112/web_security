import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const purify = DOMPurify(window);

const XSS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript\s*:/gi,
  /on\w+\s*=/gi,
  /<iframe\b[^>]*>/gi,
  /<object\b[^>]*>/gi,
  /<embed\b[^>]*>/gi,
  /eval\s*\(/gi,
  /expression\s*\(/gi,
  /document\.(cookie|write|location)/gi,
  /window\.(location|open)/gi,
  /alert\s*\(/gi,
  /<svg[^>]*onload/gi,
  /data\s*:\s*text\/html/gi,
  /vbscript\s*:/gi,
  /&#x?[0-9a-f]+;/gi,
];

export const detectXSS = (input) => {
  if (input === null || input === undefined) return { detected: false, payload: null };

  const str = typeof input === 'object' ? JSON.stringify(input) : String(input);

  for (const pattern of XSS_PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(str);
    if (match) {
      return { detected: true, payload: match[0], fullInput: str.substring(0, 500) };
    }
  }
  return { detected: false, payload: null };
};

export const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    return purify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  }
  if (Array.isArray(input)) {
    return input.map(sanitizeInput);
  }
  if (input && typeof input === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[key] = sanitizeInput(value);
    }
    return sanitized;
  }
  return input;
};

export const scanObjectForXSS = (obj, path = '') => {
  const findings = [];
  if (obj === null || obj === undefined) return findings;

  if (typeof obj === 'string') {
    const result = detectXSS(obj);
    if (result.detected) {
      findings.push({ path, payload: result.payload, value: obj.substring(0, 200) });
    }
    return findings;
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      findings.push(...scanObjectForXSS(item, `${path}[${index}]`));
    });
    return findings;
  }

  if (typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      findings.push(...scanObjectForXSS(value, path ? `${path}.${key}` : key));
    }
  }
  return findings;
};

export default { detectXSS, sanitizeInput, scanObjectForXSS };

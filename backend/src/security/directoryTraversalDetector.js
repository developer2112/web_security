const TRAVERSAL_PATTERNS = [
  /\.\.\//g,
  /\.\.\\+/g,
  /%2e%2e%2f/gi,
  /%2e%2e\//gi,
  /\.\.%2f/gi,
  /%2e%2e%5c/gi,
  /etc\/passwd/i,
  /etc\/shadow/i,
  /windows\/system32/i,
  /boot\.ini/i,
  /proc\/self/i,
  /\/var\/log/i,
];

export const detectDirectoryTraversal = (input) => {
  if (input === null || input === undefined) return { detected: false, payload: null };
  const str = typeof input === 'object' ? JSON.stringify(input) : String(input);

  for (const pattern of TRAVERSAL_PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(str);
    if (match) {
      return { detected: true, payload: match[0] };
    }
  }
  return { detected: false, payload: null };
};

export const scanObjectForTraversal = (obj, path = '') => {
  const findings = [];
  if (obj === null || obj === undefined) return findings;

  if (typeof obj === 'string') {
    const result = detectDirectoryTraversal(obj);
    if (result.detected) findings.push({ path, payload: result.payload });
    return findings;
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, i) => findings.push(...scanObjectForTraversal(item, `${path}[${i}]`)));
    return findings;
  }

  if (typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      findings.push(...scanObjectForTraversal(value, path ? `${path}.${key}` : key));
    }
  }
  return findings;
};

export default { detectDirectoryTraversal, scanObjectForTraversal };

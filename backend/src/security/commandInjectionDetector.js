const COMMAND_INJECTION_PATTERNS = [
  /;\s*(ls|cat|rm|wget|curl|bash|sh|nc|python|perl|ruby|php)\b/i,
  /\|\s*(ls|cat|rm|wget|curl|bash|sh|nc)\b/i,
  /`[^`]+`/,
  /\$\([^)]+\)/,
  /\$\{[^}]+\}/,
  /&&\s*\w+/,
  /\|\|\s*\w+/,
  />\s*\/\w+/,
  /\/etc\/passwd/i,
  /\/proc\/self/i,
  /cmd\.exe/i,
  /powershell/i,
  /system\s*\(/i,
  /exec\s*\(/i,
  /passthru\s*\(/i,
  /shell_exec\s*\(/i,
];

export const detectCommandInjection = (input) => {
  if (input === null || input === undefined) return { detected: false, payload: null };
  const str = typeof input === 'object' ? JSON.stringify(input) : String(input);

  for (const pattern of COMMAND_INJECTION_PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(str);
    if (match) {
      return { detected: true, payload: match[0] };
    }
  }
  return { detected: false, payload: null };
};

export const scanObjectForCommandInjection = (obj, path = '') => {
  const findings = [];
  if (obj === null || obj === undefined) return findings;

  if (typeof obj === 'string') {
    const result = detectCommandInjection(obj);
    if (result.detected) findings.push({ path, payload: result.payload });
    return findings;
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, i) => findings.push(...scanObjectForCommandInjection(item, `${path}[${i}]`)));
    return findings;
  }

  if (typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      findings.push(...scanObjectForCommandInjection(value, path ? `${path}.${key}` : key));
    }
  }
  return findings;
};

export default { detectCommandInjection, scanObjectForCommandInjection };

const SQL_PATTERNS = [
  /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
  /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/i,
  /\w*((\%27)|(\'))((\%6F)|o|(\%4F))((\%72)|r|(\%52))/i,
  /((\%27)|(\'))union/i,
  /exec(\s|\+)+(s|x)p\w+/i,
  /union\s+select/i,
  /drop\s+table/i,
  /insert\s+into/i,
  /delete\s+from/i,
  /update\s+\w+\s+set/i,
  /xp_cmdshell/i,
  /sp_executesql/i,
  /;\s*shutdown/i,
  /benchmark\s*\(/i,
  /sleep\s*\(\s*\d+/i,
  /waitfor\s+delay/i,
  /information_schema/i,
  /load_file\s*\(/i,
  /into\s+outfile/i,
  /or\s+1\s*=\s*1/i,
  /or\s+'1'\s*=\s*'1'/i,
  /'\s*or\s*''='/i,
  /admin'\s*--/i,
  /1'\s*or\s*'1'\s*=\s*'1/i,
  /(\%27)\s*or\s*(\%27)/i,
  /having\s+1\s*=\s*1/i,
  /group\s+by\s+.+\s+having/i,
];

export const detectSQLInjection = (input) => {
  if (input === null || input === undefined) return { detected: false, payload: null };

  const str = typeof input === 'object' ? JSON.stringify(input) : String(input);

  for (const pattern of SQL_PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(str);
    if (match) {
      return { detected: true, payload: match[0], fullInput: str.substring(0, 500) };
    }
  }
  return { detected: false, payload: null };
};

export const scanObjectForSQLi = (obj, path = '') => {
  const findings = [];
  if (obj === null || obj === undefined) return findings;

  if (typeof obj === 'string') {
    const result = detectSQLInjection(obj);
    if (result.detected) {
      findings.push({ path, payload: result.payload, value: obj.substring(0, 200) });
    }
    return findings;
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      findings.push(...scanObjectForSQLi(item, `${path}[${index}]`));
    });
    return findings;
  }

  if (typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      findings.push(...scanObjectForSQLi(value, path ? `${path}.${key}` : key));
    }
  }
  return findings;
};

export default { detectSQLInjection, scanObjectForSQLi };

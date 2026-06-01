import { scanObjectForXSS } from './xssDetector.js';
import { scanObjectForSQLi } from './sqlInjectionDetector.js';
import { scanObjectForCommandInjection } from './commandInjectionDetector.js';
import { scanObjectForTraversal } from './directoryTraversalDetector.js';

const ATTACK_SEVERITY = {
  xss: 'high',
  sql_injection: 'critical',
  command_injection: 'critical',
  directory_traversal: 'high',
  csrf: 'high',
  clickjacking: 'medium',
  session_hijacking: 'critical',
  brute_force: 'high',
  credential_stuffing: 'high',
  file_upload_abuse: 'high',
  broken_authentication: 'critical',
  broken_access_control: 'critical',
  mitm: 'critical',
};

export const scanRequest = (req) => {
  const threats = [];
  const sources = [
    { name: 'body', data: req.body },
    { name: 'query', data: req.query },
    { name: 'params', data: req.params },
  ];

  for (const source of sources) {
    if (!source.data || Object.keys(source.data).length === 0) continue;

    const xssFindings = scanObjectForXSS(source.data, source.name);
    xssFindings.forEach((f) =>
      threats.push({
        attackType: 'xss',
        severity: ATTACK_SEVERITY.xss,
        source: source.name,
        ...f,
      })
    );

    const sqliFindings = scanObjectForSQLi(source.data, source.name);
    sqliFindings.forEach((f) =>
      threats.push({
        attackType: 'sql_injection',
        severity: ATTACK_SEVERITY.sql_injection,
        source: source.name,
        ...f,
      })
    );

    const cmdFindings = scanObjectForCommandInjection(source.data, source.name);
    cmdFindings.forEach((f) =>
      threats.push({
        attackType: 'command_injection',
        severity: ATTACK_SEVERITY.command_injection,
        source: source.name,
        ...f,
      })
    );

    const traversalFindings = scanObjectForTraversal(source.data, source.name);
    traversalFindings.forEach((f) =>
      threats.push({
        attackType: 'directory_traversal',
        severity: ATTACK_SEVERITY.directory_traversal,
        source: source.name,
        ...f,
      })
    );
  }

  return threats;
};

export const getHighestSeverity = (threats) => {
  const order = { low: 0, medium: 1, high: 2, critical: 3 };
  return threats.reduce(
    (max, t) => (order[t.severity] > order[max] ? t.severity : max),
    'low'
  );
};

export { ATTACK_SEVERITY };
export default { scanRequest, getHighestSeverity, ATTACK_SEVERITY };

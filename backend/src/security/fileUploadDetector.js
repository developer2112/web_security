const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.pif',
  '.php', '.php3', '.php4', '.php5', '.phtml', '.asp', '.aspx',
  '.jsp', '.jspx', '.cgi', '.pl', '.py', '.rb', '.sh', '.bash',
  '.ps1', '.vbs', '.js', '.jar', '.war', '.htaccess', '.htpasswd',
];

const DANGEROUS_MIMES = [
  'application/x-msdownload',
  'application/x-executable',
  'application/x-php',
  'application/x-httpd-php',
  'text/x-php',
  'application/x-sh',
  'application/javascript',
];

const DOUBLE_EXTENSION = /\.(jpg|jpeg|png|gif|pdf|doc)\.(php|asp|jsp|exe|sh)$/i;
const NULL_BYTE = /%00|\x00/;

export const detectFileUploadAbuse = (filename, mimetype, size) => {
  const findings = [];

  if (!filename) return { detected: false, findings };

  const lower = filename.toLowerCase();

  if (NULL_BYTE.test(filename)) {
    findings.push({ type: 'null_byte', detail: 'Null byte injection in filename' });
  }

  if (DOUBLE_EXTENSION.test(lower)) {
    findings.push({ type: 'double_extension', detail: filename });
  }

  for (const ext of DANGEROUS_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      findings.push({ type: 'dangerous_extension', detail: ext });
      break;
    }
  }

  if (mimetype && DANGEROUS_MIMES.includes(mimetype.toLowerCase())) {
    findings.push({ type: 'dangerous_mimetype', detail: mimetype });
  }

  if (size && size > 50 * 1024 * 1024) {
    findings.push({ type: 'oversized_file', detail: `${size} bytes` });
  }

  return { detected: findings.length > 0, findings };
};

export default { detectFileUploadAbuse };

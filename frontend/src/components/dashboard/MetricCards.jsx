const metrics = [
  { key: 'activeThreats', label: 'Active Threats', icon: '⚡', color: 'text-red-400' },
  { key: 'xssAttempts', label: 'XSS Attacks', icon: '⟨/⟩', color: 'text-orange-400' },
  { key: 'sqlInjectionAttempts', label: 'SQL Injection', icon: '⛁', color: 'text-purple-400' },
  { key: 'csrfAttempts', label: 'CSRF Attempts', icon: '⟳', color: 'text-yellow-400' },
  { key: 'mitmAlerts', label: 'MITM Alerts', icon: '🔒', color: 'text-blue-400' },
  { key: 'failedLoginAttempts', label: 'Failed Logins', icon: '✕', color: 'text-pink-400' },
  { key: 'blockedRequests', label: 'Blocked Requests', icon: '🛡', color: 'text-cyber-accent' },
];

export default function MetricCards({ data = {} }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
      {metrics.map((m) => (
        <div key={m.key} className="metric-card">
          <div className="flex items-center justify-between">
            <span className={`text-lg ${m.color}`}>{m.icon}</span>
            <span className="text-2xl font-bold">{data[m.key] ?? 0}</span>
          </div>
          <p className="text-xs text-gray-500">{m.label}</p>
        </div>
      ))}
    </div>
  );
}

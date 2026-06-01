import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/security/logs?limit=100').then(({ data }) => {
      setLogs(data.logs || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="animate-spin w-8 h-8 border-2 border-cyber-accent border-t-transparent rounded-full" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Security Logs</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-cyber-border">
              <th className="pb-3 pr-4">Time</th>
              <th className="pb-3 pr-4">Category</th>
              <th className="pb-3 pr-4">Attack</th>
              <th className="pb-3 pr-4">Severity</th>
              <th className="pb-3 pr-4">IP</th>
              <th className="pb-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log._id} className="border-b border-cyber-border/50 hover:bg-cyber-bg/50">
                <td className="py-3 pr-4 text-gray-400">{new Date(log.timestamp).toLocaleString()}</td>
                <td className="py-3 pr-4">{log.category}</td>
                <td className="py-3 pr-4">{log.attackType || '-'}</td>
                <td className={`py-3 pr-4 capitalize risk-${log.severity}`}>{log.severity}</td>
                <td className="py-3 pr-4 font-mono text-xs">{log.ipAddress || '-'}</td>
                <td className="py-3">{log.blocked ? 'Blocked' : log.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

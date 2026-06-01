import { useEffect, useState } from 'react';
import { getSocket } from '../../services/socket';

const severityStyles = {
  low: 'border-l-green-500',
  medium: 'border-l-yellow-500',
  high: 'border-l-orange-500',
  critical: 'border-l-red-500 animate-pulse-glow',
};

export default function RealTimeAlerts({ initialAlerts = [] }) {
  const [alerts, setAlerts] = useState(initialAlerts);

  useEffect(() => {
    setAlerts(initialAlerts);
  }, [initialAlerts]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handler = (alert) => {
      setAlerts((prev) => [alert, ...prev].slice(0, 20));
    };

    socket.on('security:alert', handler);
    return () => socket.off('security:alert', handler);
  }, []);

  return (
    <div className="card h-96 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-400">Real-Time Security Alerts</h3>
        <span className="flex items-center gap-1.5 text-xs text-cyber-accent">
          <span className="w-2 h-2 rounded-full bg-cyber-accent animate-pulse" />
          Live
        </span>
      </div>
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {alerts.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">No active alerts</p>
        ) : (
          alerts.map((alert, i) => (
            <div
              key={alert.id || alert._id || i}
              className={`p-3 rounded-lg bg-cyber-bg border-l-4 ${severityStyles[alert.severity] || severityStyles.medium}`}
            >
              <div className="flex justify-between items-start gap-2">
                <p className="font-medium text-sm">{alert.title}</p>
                <span className="text-xs text-gray-500 whitespace-nowrap">
                  {new Date(alert.timestamp || alert.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">{alert.message}</p>
              {alert.attackType && (
                <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded bg-cyber-border text-gray-400">
                  {alert.attackType}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

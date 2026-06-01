import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toasts';

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();
  const [selectedAlert, setSelectedAlert] = useState(null);

  useEffect(() => {
    api.get('/security/alerts').then(({ data }) => {
      setAlerts(data.alerts || []);
      setLoading(false);
    });
  }, []);

  const resolve = async (id) => {
    await api.patch(`/security/alerts/${id}/resolve`);
    setAlerts((prev) => prev.map((a) => (a._id === id ? { ...a, isResolved: true } : a)));
  };

  const blockFromAlert = async (alert) => {
    const ip = alert.ipAddress || alert.ip || alert.source;
    if (!ip) return toast('No IP available on this alert', 'error');
    const ok = window.confirm(`Block IP ${ip}?`);
    if (!ok) return;
    try {
      await api.post('/security/blocks', { ip, reason: `Blocked from alert: ${alert.title}` });
      toast('IP blocked', 'success');
      // refresh alerts
      const { data } = await api.get('/security/alerts');
      setAlerts(data.alerts || []);
    } catch (err) {
      toast(err?.response?.data?.message || 'Failed to block IP', 'error');
    }
  };

  if (loading) return <div className="animate-spin w-8 h-8 border-2 border-cyber-accent border-t-transparent rounded-full" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Security Alerts</h1>
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div key={alert._id} className={`card flex justify-between items-start ${alert.isResolved ? 'opacity-60' : ''}`}>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium">{alert.title}</h3>
                <span className={`text-xs px-2 py-0.5 rounded risk-${alert.severity}`}>{alert.severity}</span>
              </div>
              <p className="text-sm text-gray-400 mt-1">{alert.message}</p>
              <p className="text-xs text-gray-500 mt-2">{new Date(alert.createdAt).toLocaleString()}</p>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setSelectedAlert(alert)} className="btn-secondary text-sm">View</button>
              {!alert.isResolved && <button onClick={() => resolve(alert._id)} className="btn-secondary text-sm">Resolve</button>}
              {(user?.role === 'super_admin' || user?.role === 'security_admin') && (
                <button onClick={() => blockFromAlert(alert)} className="btn-danger text-sm">Block IP</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Detail drawer */}
      {selectedAlert && (
        <div>
          <div className="fixed inset-0 bg-black/40" onClick={() => setSelectedAlert(null)} />
          <aside className="fixed right-0 top-0 h-full w-96 bg-cyber-card p-6 shadow-xl z-50 overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-lg font-bold">{selectedAlert.title}</h2>
                <p className="text-xs text-gray-500">{new Date(selectedAlert.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setSelectedAlert(null)} className="btn-secondary">Close</button>
              </div>
            </div>

            <div className="prose text-sm text-gray-300">
              <p>{selectedAlert.message}</p>
              <p><strong>IP:</strong> {selectedAlert.ipAddress || selectedAlert.ip || selectedAlert.source || 'N/A'}</p>
              <p><strong>Attack Type:</strong> {selectedAlert.attackType || 'N/A'}</p>
              <pre className="bg-cyber-bg p-2 rounded mt-2 text-xs overflow-auto">{JSON.stringify(selectedAlert.payload || selectedAlert, null, 2)}</pre>
            </div>

            <div className="mt-6 flex gap-2">
              {(user?.role === 'super_admin' || user?.role === 'security_admin') && (
                <button onClick={() => blockFromAlert(selectedAlert)} className="btn-danger">Block</button>
              )}
              <button onClick={() => { resolve(selectedAlert._id); setSelectedAlert({ ...selectedAlert, isResolved: true }); }} className="btn-secondary">Resolve</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

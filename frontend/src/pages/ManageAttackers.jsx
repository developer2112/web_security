import { useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from '../components/Toasts';

const isValidIp = (value) => {
  // simple IPv4 validation
  const re = /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/;
  return re.test(value.trim());
};

export default function ManageAttackers() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ip, setIp] = useState('');
  const [reason, setReason] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const toast = useToast();

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/security/blocks');
      setList(data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const blockIp = async () => {
    if (!ip) {
      toast('IP is required', 'error');
      return;
    }
    if (!isValidIp(ip)) {
      toast('Invalid IPv4 address', 'error');
      return;
    }
    setLoading(true);
    try {
      const confirm = window.confirm(`Block IP ${ip}?`);
      if (!confirm) return;
      await api.post('/security/blocks', { ip, reason });
      setIp('');
      setReason('');
      toast('IP blocked', 'success');
      fetchList();
    } finally {
      setLoading(false);
    }
  };

  const unblock = async (id) => {
    const ok = window.confirm('Unblock this IP?');
    if (!ok) return;
    setLoading(true);
    try {
      await api.delete(`/security/blocks/${id}`);
      toast('IP unblocked', 'success');
      fetchList();
    } catch (err) {
      toast('Failed to unblock', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Manage Attackers</h1>
      </header>

      <section className="card p-4">
        <div className="grid grid-cols-3 gap-2 items-end">
          <div>
            <label className="text-sm">IP Address</label>
            <input value={ip} onChange={(e) => setIp(e.target.value)} className="input w-full" placeholder="1.2.3.4" />
          </div>
          <div>
            <label className="text-sm">Reason</label>
            <input value={reason} onChange={(e) => setReason(e.target.value)} className="input w-full" placeholder="Reason" />
          </div>
          <div>
            <button onClick={blockIp} className="btn-primary w-full">Block IP</button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-medium mb-2">Blocked IPs</h2>
        {loading && <div>Loading...</div>}
        {!loading && (
          <div>
            <div className="space-y-2">
              {list.slice((page - 1) * pageSize, page * pageSize).map((b) => (
                <div key={b._id} className="card flex justify-between items-center">
                  <div>
                    <div className="font-medium">{b.ip}</div>
                    <div className="text-sm text-gray-500">{b.reason} · expires: {b.expiresAt ? new Date(b.expiresAt).toLocaleString() : 'never'}</div>
                  </div>
                  <div>
                    <button onClick={() => unblock(b._id)} className="btn-secondary">Unblock</button>
                  </div>
                </div>
              ))}
            </div>

            {list.length === 0 && <div className="text-sm text-gray-500">No blocked IPs</div>}

            {list.length > pageSize && (
              <div className="flex gap-2 mt-4">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-secondary" disabled={page === 1}>Prev</button>
                <div className="px-3 py-2">Page {page} / {Math.ceil(list.length / pageSize)}</div>
                <button onClick={() => setPage((p) => Math.min(Math.ceil(list.length / pageSize), p + 1))} className="btn-secondary" disabled={page === Math.ceil(list.length / pageSize)}>Next</button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

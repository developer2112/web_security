import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaToken, setMfaToken] = useState('');
  const [mfaUserId, setMfaUserId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, verifyMfa } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(email, password, Intl.DateTimeFormat().resolvedOptions().timeZone);
      if (result.requiresMfa) {
        setMfaUserId(result.userId);
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleMfa = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyMfa(mfaUserId, mfaToken);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid MFA code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cyber-bg p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-cyber-accent/20 items-center justify-center text-3xl mb-4">🛡</div>
          <h1 className="text-2xl font-bold">SecureVision AI</h1>
          <p className="text-gray-500 mt-1">Web Security Monitoring Platform</p>
        </div>
        <div className="card">
          {!mfaUserId ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Sign In</h2>
              {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}
              <div>
                <label className="block text-sm text-gray-400 mb-1">Email</label>
                <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Password</label>
                <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div className="flex justify-end">
                <Link to="/forgot-password" className="text-sm text-cyber-accent hover:underline">Forgot password?</Link>
              </div>
              <button type="submit" disabled={loading} className="w-full btn-primary py-3">
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
              <p className="text-center text-sm text-gray-500">
                No account? <Link to="/register" className="text-cyber-accent hover:underline">Register</Link>
              </p>
            </form>
          ) : (
            <form onSubmit={handleMfa} className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">MFA Verification</h2>
              {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}
              <p className="text-sm text-gray-400">Enter the 6-digit code from your authenticator app.</p>
              <input
                type="text"
                className="input-field text-center text-2xl tracking-widest font-mono"
                maxLength={6}
                value={mfaToken}
                onChange={(e) => setMfaToken(e.target.value.replace(/\D/g, ''))}
                required
              />
              <button type="submit" disabled={loading} className="w-full btn-primary py-3">Verify</button>
              <button type="button" onClick={() => setMfaUserId(null)} className="w-full btn-secondary">Back</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

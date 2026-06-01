import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const { forgotPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { data } = await forgotPassword(email);
    setSent(true);
    if (data.resetToken) setResetToken(data.resetToken);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cyber-bg p-4">
      <div className="w-full max-w-md card">
        <h2 className="text-lg font-semibold mb-4">Forgot Password</h2>
        {sent ? (
          <div>
            <p className="text-gray-400 mb-4">If the email exists, a reset link has been sent.</p>
            {resetToken && (
              <div className="p-3 bg-cyber-bg rounded-lg font-mono text-sm break-all">
                Dev token: <Link to={`/reset-password?token=${resetToken}`} className="text-cyber-accent">{resetToken.slice(0, 16)}...</Link>
              </div>
            )}
            <Link to="/login" className="inline-block mt-4 text-cyber-accent">Back to login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="email" className="input-field" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <button type="submit" className="w-full btn-primary">Send Reset Link</button>
          </form>
        )}
      </div>
    </div>
  );
}

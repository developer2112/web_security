import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const defaultNav = [
  { to: '/', label: 'Dashboard', icon: '◉' },
  { to: '/alerts', label: 'Alerts', icon: '⚠' },
  { to: '/logs', label: 'Security Logs', icon: '☰' },
  { to: '/reports', label: 'Reports', icon: '▣' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 bg-cyber-card border-r border-cyber-border flex flex-col fixed h-full">
        <div className="p-6 border-b border-cyber-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyber-accent/20 flex items-center justify-center text-cyber-accent text-xl">🛡</div>
            <div>
              <h1 className="font-bold text-lg">SecureVision</h1>
              <p className="text-xs text-gray-500">AI Security Platform</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {defaultNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  isActive ? 'bg-cyber-accent/10 text-cyber-accent border border-cyber-accent/30' : 'text-gray-400 hover:bg-cyber-border/30 hover:text-gray-200'
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          {(user?.role === 'super_admin' || user?.role === 'security_admin') && (
            <NavLink
              to="/manage-attackers"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  isActive ? 'bg-cyber-accent/10 text-cyber-accent border border-cyber-accent/30' : 'text-gray-400 hover:bg-cyber-border/30 hover:text-gray-200'
                }`
              }
            >
              <span>⛔</span>
              Manage Attackers
            </NavLink>
          )}
        </nav>
        <div className="p-4 border-t border-cyber-border">
          <div className="px-4 py-2 mb-2">
            <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
            <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded bg-cyber-accent/20 text-cyber-accent capitalize">
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
          <button onClick={handleLogout} className="w-full btn-secondary text-sm">
            Sign Out
          </button>
        </div>
      </aside>
      <main className="flex-1 ml-64 p-8">
        <Outlet />
      </main>
    </div>
  );
}

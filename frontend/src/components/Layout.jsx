import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="font-bold text-lg">Mock Stock Simulator</h1>
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span>{user.name} ({user.role})</span>
              <nav className="flex gap-3">
                {user.role === 'participant' && <>
                  <Link to="/dashboard">Dashboard</Link>
                  <Link to="/portfolio">Portfolio</Link>
                  <Link to="/leaderboard">Leaderboard</Link>
                </>}
                {user.role === 'admin' && <Link to="/admin">Admin</Link>}
              </nav>
              <button onClick={logout} className="bg-slate-800 text-white px-3 py-1 rounded">Logout</button>
            </div>
          )}
        </div>
      </header>
      <main className="max-w-7xl mx-auto p-4">{children}</main>
    </div>
  );
}

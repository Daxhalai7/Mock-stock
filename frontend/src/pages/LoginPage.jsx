import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/client';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [adminMode, setAdminMode] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = adminMode
        ? '/auth/admin/login'
        : isSignup
          ? '/auth/signup'
          : '/auth/login';
      const payload = adminMode || !isSignup
        ? { email: form.email, password: form.password }
        : form;

      const { data } = await API.post(endpoint, payload);
      login(data);
      navigate(data.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Auth failed');
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded shadow">
      <h2 className="text-xl font-semibold mb-4">{adminMode ? 'Admin Login' : isSignup ? 'Participant Signup' : 'Participant Login'}</h2>
      <form onSubmit={handleSubmit} className="space-y-3">
        {!adminMode && isSignup && (
          <input className="w-full border rounded p-2" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        )}
        <input className="w-full border rounded p-2" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input type="password" className="w-full border rounded p-2" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button className="w-full bg-blue-600 text-white rounded p-2">Submit</button>
      </form>
      {message && <p className="text-red-600 mt-3 text-sm">{message}</p>}
      <div className="mt-4 flex gap-2 text-sm">
        <button className="underline" onClick={() => { setAdminMode(false); setIsSignup(false); }}>Participant Login</button>
        <button className="underline" onClick={() => { setAdminMode(false); setIsSignup(true); }}>Signup</button>
        <button className="underline" onClick={() => { setAdminMode(true); setIsSignup(false); }}>Admin</button>
      </div>
    </div>
  );
}

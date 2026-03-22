import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email:'', password:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const u = await login(form.email, form.password);
      if (u.role === 'admin') navigate('/admin');
      else if (u.role === 'agent') navigate('/agent');
      else navigate('/dashboard');
    } catch (err) { setError(err.response?.data?.message || 'Login failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-hero">
          <div className="auth-brand"><span className="brand-icon large">₦</span><span className="brand-name large">Remit<span>Flow</span></span></div>
          <h1 className="auth-tagline">Money moves<br />across borders,<br /><em>effortlessly.</em></h1>
          <p className="auth-sub">Nigeria · Benin · Niger</p>
          <div className="auth-flags">🇳🇬 🇧🇯 🇳🇪</div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <h2>Welcome back</h2>
          <p className="auth-desc">Sign in to your RemitFlow account</p>
          {error && <div className="alert alert--error">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group"><label>Email</label><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@email.com" required /></div>
            <div className="form-group"><label>Password</label><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="••••••••" required /></div>
            <button type="submit" className="btn btn--primary btn--full" disabled={loading}>{loading ? <span className="btn-spinner"/> : 'Sign In'}</button>
          </form>
          <p className="auth-switch">No account? <Link to="/register">Create one</Link></p>
          <div className="demo-hint"><p>Roles: user · agent · admin</p><p>Admin is created via MongoDB</p></div>
        </div>
      </div>
    </div>
  );
}

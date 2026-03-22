import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({name:'',email:'',phone:'',password:'',country:''});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await register(form); navigate('/dashboard'); }
    catch (err) { setError(err.response?.data?.message || 'Registration failed'); }
    finally { setLoading(false); }
  };
  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-hero">
          <div className="auth-brand"><span className="brand-icon large">₦</span><span className="brand-name large">Remit<span>Flow</span></span></div>
          <h1 className="auth-tagline">Join millions<br />sending money<br /><em>the smart way.</em></h1>
          <p className="auth-sub">Nigeria · Benin · Niger</p>
          <div className="auth-flags">🇳🇬 🇧🇯 🇳🇪</div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <h2>Create account</h2>
          <p className="auth-desc">Start sending money across West Africa</p>
          {error && <div className="alert alert--error">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-row">
              <div className="form-group"><label>Full Name</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ada Okonkwo" required /></div>
              <div className="form-group"><label>Phone</label><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+234…" required /></div>
            </div>
            <div className="form-group"><label>Email</label><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@email.com" required /></div>
            <div className="form-group"><label>Password</label><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Min 6 characters" required /></div>
            <div className="form-group"><label>Country</label>
              <select value={form.country} onChange={e=>setForm({...form,country:e.target.value})} required>
                <option value="">Select country</option>
                {['Nigeria','Benin','Niger'].map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn--primary btn--full" disabled={loading}>{loading?<span className="btn-spinner"/>:'Create Account'}</button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
}

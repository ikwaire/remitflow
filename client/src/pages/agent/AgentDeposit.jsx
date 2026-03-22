import { useState } from 'react';
import api from '../../services/api';

const QUICK = [1000, 5000, 10000, 50000];

export default function AgentDeposit() {
  const [form, setForm] = useState({ userEmail:'', amount:'', currency:'NGN' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const sym = form.currency === 'NGN' ? '₦' : 'CFA';

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const r = await api.post('/agent/deposit', form);
      setResult(r.data.data);
    } catch (err) { setError(err.response?.data?.message || 'Deposit failed'); }
    finally { setLoading(false); }
  };

  if (result) return (
    <div className="page">
      <div className="success-screen">
        <div className="success-icon">✓</div>
        <h2>Deposit Successful!</h2>
        <p>User wallet has been credited</p>
        <div className="success-amount">{result.currency==='NGN'?'₦':'CFA'}{result.userNewBalance?.toLocaleString('en-NG',{minimumFractionDigits:2})}</div>
        <div className="success-details">
          <div className="success-row"><span>User's new balance</span><strong>{result.currency==='NGN'?'₦':'CFA'}{result.userNewBalance?.toLocaleString()}</strong></div>
          <div className="success-row"><span>Your commission earned</span><strong style={{color:'#c9a84c'}}>+{result.agentCommission}</strong></div>
        </div>
        <button className="btn btn--primary" style={{marginTop:'16px'}} onClick={() => { setResult(null); setForm({userEmail:'',amount:'',currency:'NGN'}); }}>New Deposit</button>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Accept Cash Deposit</h1>
        <p className="page-sub">Customer pays cash · You credit their wallet</p>
      </div>
      <div className="single-form-layout">
        <div className="card">
          <div className="agent-deposit-info">
            <p>💡 Collect cash from the customer first, then enter their details below to credit their wallet. You earn <strong>0.5% commission</strong> on every deposit.</p>
          </div>
          {error && <div className="alert alert--error">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Customer Email</label>
              <input type="email" value={form.userEmail} onChange={e=>setForm({...form,userEmail:e.target.value})} placeholder="customer@email.com" required />
            </div>
            <div className="form-group">
              <label>Cash Currency Received</label>
              <div className="currency-toggle">
                {['NGN','XOF'].map(c => (
                  <button key={c} type="button" className={`currency-toggle-btn ${form.currency===c?'active':''}`} onClick={()=>setForm({...form,currency:c})}>
                    {c==='NGN'?'🇳🇬 NGN (₦)':'🇧🇯 XOF/CFA'}
                  </button>
                ))}
              </div>
            </div>
            <div className="quick-amounts">
              <p>Quick amount</p>
              <div className="quick-amount-grid">
                {QUICK.map(q => <button key={q} type="button" className={`quick-amount-btn ${form.amount==q?'active':''}`} onClick={()=>setForm({...form,amount:String(q)})}>{sym}{q.toLocaleString()}</button>)}
              </div>
            </div>
            <div className="form-group">
              <label>Cash Amount Collected</label>
              <div className="amount-input-wrap">
                <span className="amount-currency-prefix">{sym}</span>
                <input type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="0.00" min="100" required />
              </div>
              {form.amount && <p className="form-hint" style={{color:'#c9a84c'}}>Your commission: {sym}{(parseFloat(form.amount||0)*0.005).toFixed(2)}</p>}
            </div>
            <button type="submit" className="btn btn--primary btn--full" disabled={loading || !form.userEmail || !form.amount}>
              {loading ? <span className="btn-spinner"/> : `Credit ${sym}${parseFloat(form.amount||0).toLocaleString()} to Wallet`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

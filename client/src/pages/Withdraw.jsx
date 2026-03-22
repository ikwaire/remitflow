import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Withdraw() {
  const { wallet, refreshWallet } = useAuth();
  const [agentCode, setAgentCode] = useState('');
  const [agent, setAgent] = useState(null);
  const [agentError, setAgentError] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const sym = wallet?.currency === 'NGN' ? '₦' : 'CFA';

  // Lookup agent by code
  useEffect(() => {
    if (agentCode.length < 8) { setAgent(null); return; }
    const t = setTimeout(lookupAgent, 600);
    return () => clearTimeout(t);
  }, [agentCode]);

  const lookupAgent = async () => {
    setAgentLoading(true); setAgentError('');
    try {
      const r = await api.get(`/agent/find/${agentCode}`);
      setAgent(r.data.data);
    } catch { setAgent(null); setAgentError('Agent not found. Check the code.'); }
    finally { setAgentLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const r = await api.post('/agent/withdrawal/request', { amount: parseFloat(amount), agentCode });
      setResult(r.data.data);
      await refreshWallet();
    } catch (err) { setError(err.response?.data?.message || 'Request failed'); }
    finally { setLoading(false); }
  };

  if (result) return (
    <div className="page">
      <div className="success-screen">
        <div className="success-icon" style={{background:'rgba(245,158,11,0.15)',color:'#f59e0b',border:'2px solid #f59e0b'}}>🏧</div>
        <h2>Withdrawal Requested!</h2>
        <p>Show this reference to the agent at the outlet</p>
        <div className="withdrawal-reference">{result.reference}</div>
        <div className="success-details">
          <div className="success-row"><span>Amount</span><strong>{sym}{result.amount?.toLocaleString()}</strong></div>
          <div className="success-row"><span>Agent</span><strong>{result.agentName} ({result.agentCode})</strong></div>
          <div className="success-row"><span>Location</span><strong>{result.agentLocation || '—'}</strong></div>
          <div className="success-row"><span>Remaining balance</span><strong>{sym}{result.newBalance?.toLocaleString()}</strong></div>
        </div>
        <div className="alert alert--success" style={{marginTop:'16px',textAlign:'center'}}>
          ⏳ Agent must authorize this request. Funds held until authorized or rejected.
        </div>
        <button className="btn btn--primary" style={{marginTop:'16px'}} onClick={() => { setResult(null); setAmount(''); setAgentCode(''); setAgent(null); }}>
          New Request
        </button>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Cash Withdrawal</h1>
        <p className="page-sub">Withdraw cash at an authorized agent outlet</p>
      </div>

      <div className="single-form-layout">
        <div className="card">
          <div className="how-it-works">
            <h3>How it works</h3>
            <div className="hiw-steps">
              <div className="hiw-step"><span className="hiw-num">1</span><p>Enter the agent code from the outlet</p></div>
              <div className="hiw-step"><span className="hiw-num">2</span><p>Enter the amount you want to withdraw</p></div>
              <div className="hiw-step"><span className="hiw-num">3</span><p>Your wallet is debited and a reference is generated</p></div>
              <div className="hiw-step"><span className="hiw-num">4</span><p>Show the reference to the agent — they authorize and pay cash</p></div>
            </div>
          </div>

          <div className="wallet-summary" style={{margin:'20px 0'}}>
            <p>Available Balance</p>
            <h2>{sym}{wallet?.balance?.toLocaleString('en-NG',{minimumFractionDigits:2})}</h2>
          </div>

          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Agent Code</label>
              <input
                value={agentCode}
                onChange={e => { setAgentCode(e.target.value.toUpperCase()); setAgentError(''); }}
                placeholder="e.g. AGT-NG-0001"
                style={{textTransform:'uppercase', letterSpacing:'0.05em'}}
              />
              {agentLoading && <p className="form-hint">Looking up agent…</p>}
              {agentError && <p className="form-error">{agentError}</p>}
              {agent && (
                <div className="agent-found">
                  <span className="agent-found-icon">✓</span>
                  <div>
                    <p className="agent-found-name">{agent.name}</p>
                    <p className="agent-found-loc">{agent.agentLocation} · {agent.country}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Amount to Withdraw</label>
              <div className="amount-input-wrap">
                <span className="amount-currency-prefix">{sym}</span>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" min="100" step="1"
                  style={{borderColor: amount && parseFloat(amount) > wallet?.balance ? '#ef4444' : ''}} />
              </div>
              {amount && parseFloat(amount) > wallet?.balance && <p className="form-error">Exceeds available balance</p>}
              <p className="form-hint">Minimum withdrawal: {sym}100</p>
            </div>

            <button type="submit" className="btn btn--primary btn--full"
              disabled={loading || !agent || !amount || parseFloat(amount) < 100 || parseFloat(amount) > wallet?.balance}>
              {loading ? <span className="btn-spinner"/> : 'Request Withdrawal →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AgentWithdrawals() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refInput, setRefInput] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');
  const [rejectRef, setRejectRef] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => { fetchPending(); }, []);

  const fetchPending = async () => {
    setLoading(true);
    try { const r = await api.get('/agent/pending-withdrawals'); setPending(r.data.data); }
    catch {} finally { setLoading(false); }
  };

  const authorize = async (reference) => {
    setActionLoading(reference); setMsg('');
    try {
      const r = await api.post('/agent/withdrawal/authorize', { reference });
      setMsg(r.data.message); setMsgType('success');
      fetchPending();
    } catch (e) { setMsg(e.response?.data?.message || 'Failed'); setMsgType('error'); }
    finally { setActionLoading(''); }
  };

  const reject = async () => {
    if (!rejectRef) return;
    setActionLoading(rejectRef); setMsg('');
    try {
      const r = await api.post('/agent/withdrawal/reject', { reference: rejectRef, reason: rejectReason });
      setMsg(r.data.message); setMsgType('success');
      setRejectRef(''); setRejectReason('');
      fetchPending();
    } catch (e) { setMsg(e.response?.data?.message || 'Failed'); setMsgType('error'); }
    finally { setActionLoading(''); }
  };

  const authorizeByRef = async (e) => {
    e.preventDefault(); if (!refInput.trim()) return;
    await authorize(refInput.trim().toUpperCase());
    setRefInput('');
  };

  const sym = (cur) => cur === 'NGN' ? '₦' : 'CFA';
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Withdrawal Requests</h1>
        <p className="page-sub">Authorize and pay cash to customers</p>
      </div>

      {msg && <div className={`alert alert--${msgType}`}>{msg}</div>}

      {/* Manual reference entry */}
      <div className="card" style={{marginBottom:'24px'}}>
        <h3 style={{marginBottom:'12px',fontSize:'0.9rem',color:'var(--text-secondary)'}}>Authorize by Reference Number</h3>
        <form onSubmit={authorizeByRef} style={{display:'flex',gap:'12px'}}>
          <input value={refInput} onChange={e=>setRefInput(e.target.value.toUpperCase())} placeholder="TXN1234567890ABCDE"
            style={{flex:1,background:'var(--bg-input)',border:'1px solid var(--border-strong)',color:'var(--text-primary)',padding:'12px 14px',borderRadius:'8px',fontFamily:'monospace',fontSize:'0.85rem'}} />
          <button type="submit" className="btn btn--primary" disabled={!refInput || !!actionLoading}>Authorize</button>
        </form>
      </div>

      {/* Pending list */}
      <div className="section">
        <div className="section-header">
          <h3>Pending Requests ({pending.length})</h3>
          <button className="see-all" onClick={fetchPending}>↻ Refresh</button>
        </div>

        {loading ? <div className="table-loading">Loading…</div>
          : pending.length === 0 ? <div className="table-empty"><span style={{fontSize:40}}>✅</span><p>No pending withdrawals</p></div>
          : (
          <div className="withdrawal-cards">
            {pending.map(tx => (
              <div key={tx._id} className="withdrawal-card">
                <div className="wc-header">
                  <div className="wc-user">
                    <div className="wc-avatar">{tx.senderId?.name?.[0]}</div>
                    <div>
                      <p className="wc-name">{tx.senderId?.name}</p>
                      <p className="wc-email">{tx.senderId?.email}</p>
                      <p className="wc-country">{tx.senderId?.country}</p>
                    </div>
                  </div>
                  <div className="wc-amount">
                    <p className="wc-amount-val">{sym(tx.currencyFrom)}{tx.amount?.toLocaleString()}</p>
                    <p className="wc-amount-label">Cash to pay</p>
                  </div>
                </div>
                <div className="wc-ref">{tx.reference}</div>
                <p className="wc-time">{fmtDate(tx.timestamp)}</p>
                <div className="wc-actions">
                  <button className="btn btn--primary" style={{flex:1}} onClick={() => authorize(tx.reference)} disabled={actionLoading === tx.reference}>
                    {actionLoading === tx.reference ? <span className="btn-spinner"/> : `✓ Authorize · Pay ${sym(tx.currencyFrom)}${tx.amount?.toLocaleString()}`}
                  </button>
                  <button className="btn" style={{background:'rgba(239,68,68,0.15)',color:'#ef4444',border:'1px solid rgba(239,68,68,0.3)',padding:'13px 16px'}}
                    onClick={() => setRejectRef(tx.reference)}>✕ Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject modal */}
      {rejectRef && (
        <div className="modal-overlay" onClick={() => setRejectRef('')}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Reject Withdrawal</h3>
            <p style={{color:'var(--text-secondary)',marginBottom:'16px'}}>Ref: {rejectRef}</p>
            <p style={{color:'var(--text-muted)',fontSize:'0.85rem',marginBottom:'16px'}}>Funds will be returned to user's wallet immediately.</p>
            <div className="form-group">
              <label>Reason (optional)</label>
              <input value={rejectReason} onChange={e=>setRejectReason(e.target.value)} placeholder="e.g. Identity verification failed" />
            </div>
            <div style={{display:'flex',gap:'12px',marginTop:'16px'}}>
              <button className="btn btn--full" style={{background:'transparent',border:'1px solid var(--border-strong)',color:'var(--text-secondary)'}} onClick={() => setRejectRef('')}>Cancel</button>
              <button className="btn btn--full" style={{background:'#ef4444',color:'#fff'}} onClick={reject}>Reject & Refund</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

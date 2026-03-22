import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SendMoney() {
  const { wallet, refreshWallet } = useAuth();
  const [form, setForm] = useState({ recipientEmail: '', amount: '', note: '' });
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const sym = wallet?.currency === 'NGN' ? '₦' : 'CFA';
  const otherSym = wallet?.currency === 'NGN' ? 'CFA' : '₦';
  const otherCur = wallet?.currency === 'NGN' ? 'XOF' : 'NGN';

  useEffect(() => {
    if (!form.amount || parseFloat(form.amount) < 1) { setPreview(null); return; }
    const t = setTimeout(fetchPreview, 500);
    return () => clearTimeout(t);
  }, [form.amount]);

  const fetchPreview = async () => {
    if (!wallet?.currency) return;
    setPreviewLoading(true);
    try {
      const r = await api.get(`/transfer/rate?from=${wallet.currency}&to=${otherCur}&amount=${form.amount}`);
      setPreview(r.data.data);
    } catch {} finally { setPreviewLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setSuccess(''); setLoading(true);
    try {
      const r = await api.post('/transfer/send', form);
      setSuccess(r.data.message);
      setForm({ recipientEmail: '', amount: '', note: '' });
      setPreview(null);
      await refreshWallet();
    } catch (err) { setError(err.response?.data?.message || 'Transfer failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Send Money</h1>
        <p className="page-sub">Cross-border transfers — Nigeria, Benin, Niger</p>
      </div>

      <div className="send-layout">
        <div className="card send-form-card">
          {success && <div className="alert alert--success">✓ {success}</div>}
          {error && <div className="alert alert--error">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Recipient Email</label>
              <input type="email" value={form.recipientEmail} onChange={e => setForm({...form, recipientEmail:e.target.value})} placeholder="recipient@email.com" required />
            </div>
            <div className="form-group">
              <label>Amount ({wallet?.currency})</label>
              <div className="amount-input-wrap">
                <span className="amount-currency-prefix">{sym}</span>
                <input type="number" value={form.amount} onChange={e => { setForm({...form, amount:e.target.value}); setError(''); }} placeholder="0.00" min="1" step="0.01" required />
              </div>
              {/* Live equivalent display */}
              {preview && !previewLoading && (
                <div className="live-equiv">
                  <span>≈ {otherSym} {preview.convertedAmountFull?.toLocaleString('en-NG', {minimumFractionDigits:2})}</span>
                  <span className="live-equiv-label">in {otherCur} before fees</span>
                </div>
              )}
              <p className="form-hint">Available: {sym}{wallet?.balance?.toLocaleString()}</p>
            </div>
            <div className="form-group">
              <label>Note (optional)</label>
              <input value={form.note} onChange={e => setForm({...form, note:e.target.value})} placeholder="What is this for?" />
            </div>
            <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
              {loading ? <span className="btn-spinner"/> : 'Send Money →'}
            </button>
          </form>
        </div>

        <div className="card rate-panel">
          <h3 className="rate-panel-title">Transfer Preview</h3>
          {!form.amount || parseFloat(form.amount) < 1 ? (
            <div className="rate-empty"><span style={{fontSize:40}}>💱</span><p>Enter an amount to preview</p></div>
          ) : previewLoading ? (
            <div className="rate-loading">Calculating…</div>
          ) : preview ? (
            <div className="rate-details">
              <div className="rate-row"><span>You send</span><strong>{sym}{parseFloat(form.amount).toLocaleString()}</strong></div>
              <div className="rate-row"><span>Platform fee (1.5%)</span><strong style={{color:'#f59e0b'}}>− {sym}{preview.fee}</strong></div>
              <div className="rate-row"><span>Exchange rate</span><strong>1 {wallet?.currency} = {preview.exchangeRate} {otherCur}</strong></div>
              <div className="rate-divider"/>
              <div className="rate-row rate-row--total">
                <span>Recipient gets</span>
                <strong className="rate-converted">{otherSym} {preview.convertedAmount?.toLocaleString('en-NG',{minimumFractionDigits:2})}</strong>
              </div>

              {/* Dual currency breakdown */}
              <div className="dual-currency-box">
                <div className="dual-cur-item">
                  <span className="dual-cur-flag">🇳🇬</span>
                  <div><p className="dual-cur-amount">₦ {wallet?.currency === 'NGN' ? parseFloat(form.amount).toLocaleString() : preview.convertedAmountFull?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p><p className="dual-cur-label">Nigerian Naira</p></div>
                </div>
                <div className="dual-cur-arrow">⇄</div>
                <div className="dual-cur-item">
                  <span className="dual-cur-flag">🇧🇯🇳🇪</span>
                  <div><p className="dual-cur-amount">CFA {wallet?.currency === 'XOF' ? parseFloat(form.amount).toLocaleString() : preview.convertedAmountFull?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p><p className="dual-cur-label">West African CFA</p></div>
                </div>
              </div>
              <p className="rate-note">Rate locked at time of transfer · 1.5% fee</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

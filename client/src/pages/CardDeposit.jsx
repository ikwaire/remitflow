import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const QUICK_AMOUNTS = [5000, 10000, 25000, 50000];

function formatCardNumber(val) {
  return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}
function formatExpiry(val) {
  const v = val.replace(/\D/g, '').slice(0, 4);
  return v.length >= 2 ? v.slice(0,2) + '/' + v.slice(2) : v;
}

export default function CardDeposit() {
  const { wallet, refreshWallet } = useAuth();
  const [step, setStep] = useState('amount'); // amount → card → processing → success
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(wallet?.currency || 'NGN');
  const [card, setCard] = useState({ number:'', expiry:'', cvv:'', name:'' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const sym = currency === 'NGN' ? '₦' : 'CFA';
  const walletSym = wallet?.currency === 'NGN' ? '₦' : 'CFA';

  const getNetwork = (n) => {
    const d = n.replace(/\s/g,'')[0];
    if (d === '4') return { name:'Visa', color:'#1a1f71', logo:'VISA' };
    if (d === '5') return { name:'Mastercard', color:'#eb001b', logo:'MC' };
    return { name:'Card', color:'#555', logo:'···' };
  };
  const network = getNetwork(card.number);

  const handleCardChange = (field, val) => {
    if (field === 'number') val = formatCardNumber(val);
    if (field === 'expiry') val = formatExpiry(val);
    if (field === 'cvv') val = val.replace(/\D/g,'').slice(0,3);
    setCard(p => ({ ...p, [field]: val }));
  };

  const handlePay = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    setStep('processing');
    // Simulate network delay
    await new Promise(r => setTimeout(r, 2200));
    try {
      const r = await api.post('/wallet/card-deposit', {
        amount: parseFloat(amount), currency,
        cardNumber: card.number.replace(/\s/g,''),
        cardExpiry: card.expiry, cardCvv: card.cvv, cardName: card.name,
      });
      setResult(r.data.data);
      setStep('success');
      await refreshWallet();
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed. Check card details.');
      setStep('card');
    } finally { setLoading(false); }
  };

  if (step === 'processing') return (
    <div className="page">
      <div className="processing-screen">
        <div className="processing-ring"><div className="processing-spinner"/></div>
        <h2>Processing Payment</h2>
        <p>Connecting to payment network…</p>
        <div className="processing-steps">
          <div className="proc-step proc-step--done">✓ Card verified</div>
          <div className="proc-step proc-step--active">↻ Authorizing…</div>
          <div className="proc-step">  Crediting wallet</div>
        </div>
      </div>
    </div>
  );

  if (step === 'success') return (
    <div className="page">
      <div className="success-screen">
        <div className="success-icon">✓</div>
        <h2>Payment Successful!</h2>
        <p>Your wallet has been credited</p>
        <div className="success-amount">{walletSym}{result?.credited?.toLocaleString('en-NG',{minimumFractionDigits:2})}</div>
        <div className="success-details">
          <div className="success-row"><span>Amount charged</span><span>{sym}{parseFloat(amount).toLocaleString()}</span></div>
          <div className="success-row"><span>Card</span><span>····{card.number.replace(/\s/g,'').slice(-4)}</span></div>
          <div className="success-row"><span>New balance</span><span>{walletSym}{result?.balance?.toLocaleString('en-NG',{minimumFractionDigits:2})}</span></div>
        </div>
        <button className="btn btn--primary" onClick={() => { setStep('amount'); setAmount(''); setCard({number:'',expiry:'',cvv:'',name:''}); setResult(null); }}>
          Make Another Deposit
        </button>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Card Deposit</h1>
        <p className="page-sub">Fund your wallet securely with a debit or credit card</p>
      </div>

      {/* Step indicator */}
      <div className="deposit-steps">
        <div className={`dep-step ${step === 'amount' ? 'dep-step--active' : step === 'card' ? 'dep-step--done' : 'dep-step--done'}`}>
          <span>1</span> Amount
        </div>
        <div className="dep-step-line"/>
        <div className={`dep-step ${step === 'card' ? 'dep-step--active' : ''}`}>
          <span>2</span> Card Details
        </div>
      </div>

      <div className="single-form-layout">
        {step === 'amount' && (
          <div className="card">
            <div className="wallet-summary">
              <p>Current Balance</p>
              <h2>{walletSym}{wallet?.balance?.toLocaleString('en-NG',{minimumFractionDigits:2})}</h2>
            </div>

            <div className="form-group" style={{marginBottom:'16px'}}>
              <label>Deposit Currency</label>
              <div className="currency-toggle">
                {['NGN','XOF'].map(c => (
                  <button key={c} type="button"
                    className={`currency-toggle-btn ${currency===c?'active':''}`}
                    onClick={() => setCurrency(c)}>
                    {c === 'NGN' ? '🇳🇬 NGN' : '🇧🇯 XOF/CFA'}
                  </button>
                ))}
              </div>
              {currency !== wallet?.currency && <p className="form-hint" style={{color:'#c9a84c'}}>Will be converted to {wallet?.currency} at current rates</p>}
            </div>

            <div className="quick-amounts">
              <p>Quick select</p>
              <div className="quick-amount-grid">
                {QUICK_AMOUNTS.map(q => (
                  <button key={q} type="button" className={`quick-amount-btn ${amount==q?'active':''}`} onClick={() => setAmount(String(q))}>
                    {sym}{q.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Or enter amount</label>
              <div className="amount-input-wrap">
                <span className="amount-currency-prefix">{sym}</span>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" min="100" step="1" />
              </div>
              <p className="form-hint">Minimum deposit: {sym}100</p>
            </div>
            <button className="btn btn--primary btn--full" disabled={!amount || parseFloat(amount) < 100}
              onClick={() => setStep('card')}>
              Continue to Card Details →
            </button>
          </div>
        )}

        {step === 'card' && (
          <div className="card">
            {error && <div className="alert alert--error">{error}</div>}

            {/* Card preview */}
            <div className="card-preview" style={{ background: `linear-gradient(135deg, ${network.color}, #1a1a2e)` }}>
              <div className="card-preview-top">
                <span className="card-chip">▬▬</span>
                <span className="card-network-logo">{network.logo}</span>
              </div>
              <div className="card-preview-number">
                {(card.number || '•••• •••• •••• ••••').padEnd(19, '•')}
              </div>
              <div className="card-preview-bottom">
                <div><p className="card-preview-label">Card Holder</p><p className="card-preview-value">{card.name || 'FULL NAME'}</p></div>
                <div><p className="card-preview-label">Expires</p><p className="card-preview-value">{card.expiry || 'MM/YY'}</p></div>
              </div>
            </div>

            <div className="charge-summary">
              Charging <strong>{sym}{parseFloat(amount).toLocaleString()}</strong> to your card
            </div>

            <form onSubmit={handlePay} className="auth-form">
              <div className="form-group">
                <label>Card Number</label>
                <input value={card.number} onChange={e => handleCardChange('number', e.target.value)} placeholder="0000 0000 0000 0000" maxLength={19} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Expiry Date</label>
                  <input value={card.expiry} onChange={e => handleCardChange('expiry', e.target.value)} placeholder="MM/YY" maxLength={5} required />
                </div>
                <div className="form-group">
                  <label>CVV</label>
                  <input value={card.cvv} onChange={e => handleCardChange('cvv', e.target.value)} placeholder="123" maxLength={3} required type="password" />
                </div>
              </div>
              <div className="form-group">
                <label>Name on Card</label>
                <input value={card.name} onChange={e => handleCardChange('name', e.target.value.toUpperCase())} placeholder="ADA OKONKWO" required />
              </div>
              <div className="security-note">🔒 Your card details are encrypted and never stored</div>
              <div style={{display:'flex',gap:'12px'}}>
                <button type="button" className="btn btn--full" style={{background:'transparent',border:'1px solid var(--border-strong)',color:'var(--text-secondary)'}} onClick={() => setStep('amount')}>← Back</button>
                <button type="submit" className="btn btn--primary btn--full">Pay {sym}{parseFloat(amount).toLocaleString()}</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

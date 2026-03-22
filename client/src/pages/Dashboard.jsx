import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import TransactionTable from '../components/TransactionTable';

export default function Dashboard() {
  const { user, wallet, refreshWallet } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [txLoading, setTxLoading] = useState(true);

  useEffect(() => { refreshWallet(); fetchTx(); }, []);

  const fetchTx = async () => {
    try { const r = await api.get('/transfer/transactions?limit=5'); setTransactions(r.data.data.transactions); }
    catch {} finally { setTxLoading(false); }
  };

  const sym = wallet?.currency === 'NGN' ? '₦' : 'CFA';
  const fmtBal = b => b !== undefined ? `${sym}${Number(b).toLocaleString('en-NG',{minimumFractionDigits:2})}` : '—';
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="page">
      <div className="page-header">
        <div><p className="greeting-sub">{greet},</p><h1 className="page-title">{user?.name?.split(' ')[0]} 👋</h1></div>
        <div className="country-badge">{user?.country} · {wallet?.currency}</div>
      </div>

      <div className="balance-card">
        <div className="balance-card-inner">
          <p className="balance-card-label">Total Balance</p>
          <h2 className="balance-card-amount">{fmtBal(wallet?.balance)}</h2>
          <p className="balance-card-currency">{wallet?.currency} Wallet</p>
          <div className="balance-card-shine" />
        </div>
        <div className="balance-card-actions">
          <Link to="/deposit" className="balance-action-btn">💳 Add Funds</Link>
          <Link to="/withdraw" className="balance-action-btn balance-action-btn--ghost">🏧 Withdraw</Link>
        </div>
      </div>

      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="quick-action-grid">
          <Link to="/send" className="quick-action-card"><span className="qa-icon">↗</span><span>Send Money</span></Link>
          <Link to="/deposit" className="quick-action-card"><span className="qa-icon">💳</span><span>Card Deposit</span></Link>
          <Link to="/withdraw" className="quick-action-card"><span className="qa-icon">🏧</span><span>Cash Out</span></Link>
          <Link to="/transactions" className="quick-action-card"><span className="qa-icon">≡</span><span>History</span></Link>
        </div>
      </div>

      <div className="stat-row">
        <div className="stat-card"><p className="stat-label">Countries</p><p className="stat-value">🇳🇬 🇧🇯 🇳🇪</p></div>
        <div className="stat-card"><p className="stat-label">Exchange Rate</p><p className="stat-value">1 NGN = 0.75 CFA</p></div>
        <div className="stat-card"><p className="stat-label">Transfer Fee</p><p className="stat-value">1.5%</p></div>
      </div>

      <div className="section">
        <div className="section-header">
          <h3>Recent Transactions</h3>
          <Link to="/transactions" className="see-all">See all →</Link>
        </div>
        <TransactionTable transactions={transactions} loading={txLoading} />
      </div>
    </div>
  );
}

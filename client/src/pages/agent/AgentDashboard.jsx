import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function AgentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchDash(); }, []);

  const fetchDash = async () => {
    try { const r = await api.get('/agent/dashboard'); setData(r.data.data); }
    catch {} finally { setLoading(false); }
  };

  const fmt = (n, cur='NGN') => {
    const s = cur==='NGN'?'₦':'CFA';
    return `${s}${Number(n||0).toLocaleString('en-NG',{minimumFractionDigits:2})}`;
  };
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});

  if (loading) return <div className="page"><div className="table-loading">Loading dashboard…</div></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Dashboard</h1>
          <p className="page-sub">{data?.agent?.agentLocation} · {data?.agent?.country}</p>
        </div>
        <div className="agent-code-pill">{data?.agent?.agentCode}</div>
      </div>

      <div className="stat-row" style={{gridTemplateColumns:'repeat(3,1fr)'}}>
        <div className="stat-card stat-card--warning">
          <p className="stat-label">Pending Withdrawals</p>
          <p className="stat-value" style={{color:'#f59e0b'}}>{data?.stats?.pendingWithdrawals}</p>
          <p className="stat-sub">Awaiting your authorization</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Total Transactions</p>
          <p className="stat-value">{data?.stats?.totalTransactions}</p>
        </div>
        <div className="stat-card stat-card--gold">
          <p className="stat-label">Total Commission Earned</p>
          <p className="stat-value" style={{color:'#c9a84c'}}>{fmt(data?.stats?.totalCommission, user?.country==='Nigeria'?'NGN':'XOF')}</p>
        </div>
      </div>

      {/* Pending withdrawals alert */}
      {data?.pendingWithdrawals?.length > 0 && (
        <div className="pending-alert">
          <h3>⏳ Pending Withdrawal Requests ({data.pendingWithdrawals.length})</h3>
          <div className="pending-list">
            {data.pendingWithdrawals.map(tx => (
              <div key={tx._id} className="pending-item">
                <div className="pending-user">
                  <div className="pending-avatar">{tx.senderId?.name?.[0]}</div>
                  <div>
                    <p className="pending-name">{tx.senderId?.name}</p>
                    <p className="pending-email">{tx.senderId?.email}</p>
                  </div>
                </div>
                <div className="pending-amount">{tx.currencyFrom === 'NGN' ? '₦' : 'CFA'}{tx.amount?.toLocaleString()}</div>
                <div className="pending-ref">{tx.reference}</div>
                <a href="/agent/withdrawals" className="btn btn--sm btn--warning">Authorize →</a>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="section">
        <div className="section-header"><h3>Recent Activity</h3></div>
        <div className="tx-table-wrap">
          <table className="tx-table">
            <thead><tr><th>Type</th><th>User</th><th>Amount</th><th>Commission</th><th>Status</th><th>Time</th></tr></thead>
            <tbody>
              {data?.recentTransactions?.map(tx => (
                <tr key={tx._id}>
                  <td><span className={`tx-type-badge tx-type--${tx.type}`}>{tx.type === 'agent_deposit' ? '⊕ Deposit' : '🏧 Withdrawal'}</span></td>
                  <td>{tx.senderId?.name || '—'}</td>
                  <td style={{fontWeight:600}}>{tx.currencyFrom==='NGN'?'₦':'CFA'}{tx.amount?.toLocaleString()}</td>
                  <td style={{color:'#c9a84c'}}>{tx.agentCommission > 0 ? `+${tx.agentCommission}` : '—'}</td>
                  <td><span className="status-dot" style={{color:tx.status==='completed'?'#22c55e':'#f59e0b'}}>● {tx.status}</span></td>
                  <td className="tx-date">{fmtDate(tx.timestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

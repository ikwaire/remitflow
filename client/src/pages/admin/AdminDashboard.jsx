import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.get('/admin/dashboard').then(r=>setData(r.data.data)).catch(()=>{}).finally(()=>setLoading(false)); }, []);

  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric'});

  if (loading) return <div className="page"><div className="table-loading">Loading dashboard…</div></div>;

  const s = data?.stats || {};
  const TYPE_C = { send:'#ef4444',receive:'#22c55e',card_deposit:'#22c55e',agent_deposit:'#22c55e',agent_withdrawal:'#f59e0b' };
  const TYPE_L = { send:'Sent',receive:'Received',card_deposit:'Card Dep.',agent_deposit:'Agent Dep.',agent_withdrawal:'Cash Out' };

  return (
    <div className="page">
      <div className="page-header"><h1 className="page-title">Admin Dashboard</h1><p className="page-sub">System overview</p></div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'28px'}}>
        {[
          {label:'Total Users', value:s.totalUsers, color:'var(--gold)'},
          {label:'Total Agents', value:s.totalAgents, color:'#22c55e'},
          {label:'Transactions', value:s.totalTransactions, color:'#a855f7'},
          {label:'Pending KYC', value:s.pendingKYC, color:'#f59e0b'},
        ].map(({label,value,color}) => (
          <div key={label} className="stat-card">
            <p className="stat-label">{label}</p>
            <p className="stat-value" style={{color,fontSize:'1.6rem'}}>{value}</p>
          </div>
        ))}
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'12px',marginBottom:'28px'}}>
        <div className="stat-card stat-card--gold">
          <p className="stat-label">Platform Fees Collected</p>
          <p className="stat-value" style={{color:'#c9a84c'}}>₦{s.totalPlatformFees?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
          <p className="stat-sub">From cross-border transfers · {s.feeRate}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Agent Commissions Paid</p>
          <p className="stat-value" style={{color:'#22c55e'}}>₦{s.totalAgentCommissions?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
          <p className="stat-sub">0.5% on agent operations</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Monthly Send Volume</p>
          <p className="stat-value">₦{s.monthlyVolume?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
          <p className="stat-sub">Last 30 days</p>
        </div>
      </div>

      {s.frozenAccounts > 0 && (
        <div className="alert alert--error" style={{marginBottom:'24px'}}>⚠️ {s.frozenAccounts} account(s) currently frozen — <a href="/admin/users">Review</a></div>
      )}

      <div className="section">
        <div className="section-header"><h3>Recent Transactions</h3><a href="/admin/transactions" className="see-all">View all →</a></div>
        <div className="tx-table-wrap">
          <table className="tx-table">
            <thead><tr><th>Type</th><th>Sender</th><th>Receiver/Agent</th><th>Amount</th><th>Fee</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {data?.recentTransactions?.map(tx => (
                <tr key={tx._id}>
                  <td><span className="tx-type-badge" style={{background:`${TYPE_C[tx.type]||'#8a8f9e'}20`,color:TYPE_C[tx.type]||'#8a8f9e'}}>{TYPE_L[tx.type]||tx.type}</span></td>
                  <td>{tx.senderId?.name||'—'}<br/><span style={{fontSize:'0.72rem',color:'var(--text-muted)'}}>{tx.senderId?.country}</span></td>
                  <td>{tx.receiverId?.name||tx.agentId?.agentCode||'—'}</td>
                  <td style={{fontWeight:600}}>{tx.currencyFrom==='NGN'?'₦':'CFA'}{tx.amount?.toLocaleString()}</td>
                  <td style={{color:'#c9a84c'}}>{tx.fee>0?`${tx.currencyFrom==='NGN'?'₦':'CFA'}${tx.fee}`:tx.agentCommission>0?`+${tx.agentCommission}(agent)`:'—'}</td>
                  <td><span style={{color:tx.status==='completed'?'#22c55e':'#f59e0b',fontSize:'0.78rem'}}>● {tx.status}</span></td>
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

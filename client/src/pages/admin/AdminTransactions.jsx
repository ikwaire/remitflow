import { useEffect, useState } from 'react';
import api from '../../services/api';

const TYPE_META = {
  send:            { label:'Sent',         color:'#ef4444' },
  receive:         { label:'Received',     color:'#22c55e' },
  card_deposit:    { label:'Card Dep.',    color:'#22c55e' },
  agent_deposit:   { label:'Agent Dep.',  color:'#22c55e' },
  agent_withdrawal:{ label:'Cash Out',    color:'#f59e0b' },
};
const STATUS_C = { completed:'#22c55e', awaiting_agent:'#f59e0b', pending:'#f59e0b', failed:'#ef4444', rejected:'#ef4444', reversed:'#8b5cf6' };

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({page:1,pages:1,total:0});
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchTx = async (page=1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({page, limit:25});
      if (typeFilter) params.set('type', typeFilter);
      if (statusFilter) params.set('status', statusFilter);
      const r = await api.get(`/admin/transactions?${params}`);
      setTransactions(r.data.data.transactions);
      setPagination(r.data.data.pagination);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchTx(1); }, [typeFilter, statusFilter]);

  const sym = cur => cur==='NGN'?'₦':'CFA';
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});

  const totalVolume = transactions.filter(t=>['send','card_deposit','agent_deposit'].includes(t.type)).reduce((s,t)=>s+t.amount,0);
  const totalFees = transactions.reduce((s,t)=>s+(t.fee||0)+(t.agentCommission||0),0);

  return (
    <div className="page">
      <div className="page-header">
        <div><h1 className="page-title">All Transactions</h1><p className="page-sub">{pagination.total} total records</p></div>
        <div style={{display:'flex',gap:'12px'}}>
          <div className="stat-card" style={{padding:'12px 16px',textAlign:'center'}}>
            <p className="stat-label">Volume (page)</p>
            <p className="stat-value" style={{fontSize:'0.95rem',color:'var(--gold)'}}>₦{totalVolume.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
          </div>
          <div className="stat-card" style={{padding:'12px 16px',textAlign:'center'}}>
            <p className="stat-label">Fees (page)</p>
            <p className="stat-value" style={{fontSize:'0.95rem',color:'#22c55e'}}>₦{totalFees.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="admin-filters">
        <div className="filter-tabs" style={{marginBottom:0}}>
          {['','send','receive','card_deposit','agent_deposit','agent_withdrawal'].map(t=>(
            <button key={t} className={`filter-tab ${typeFilter===t?'active':''}`} onClick={()=>setTypeFilter(t)}>
              {t===''?'All Types':TYPE_META[t]?.label||t}
            </button>
          ))}
        </div>
        <div className="filter-tabs" style={{marginBottom:0}}>
          {['','completed','awaiting_agent','pending','failed','rejected'].map(s=>(
            <button key={s} className={`filter-tab ${statusFilter===s?'active':''}`} onClick={()=>setStatusFilter(s)} style={{fontSize:'0.75rem'}}>
              {s===''?'All Status':s.replace('_',' ')}
            </button>
          ))}
        </div>
      </div>

      {loading ? <div className="table-loading">Loading…</div> : transactions.length===0 ? (
        <div className="table-empty"><span style={{fontSize:40}}>📭</span><p>No transactions found</p></div>
      ) : (
        <div className="tx-table-wrap">
          <table className="tx-table">
            <thead>
              <tr><th>Ref</th><th>Type</th><th>Sender</th><th>Receiver</th><th>Agent</th><th>Amount</th><th>Converted</th><th>Fee</th><th>Comm.</th><th>Status</th><th>Date</th></tr>
            </thead>
            <tbody>
              {transactions.map(tx => {
                const m = TYPE_META[tx.type]||{label:tx.type,color:'#8a8f9e'};
                return (
                  <tr key={tx._id}>
                    <td className="tx-ref">{tx.reference}</td>
                    <td><span className="tx-type-badge" style={{background:`${m.color}20`,color:m.color,fontSize:'0.72rem'}}>{m.label}</span></td>
                    <td style={{fontSize:'0.82rem'}}>{tx.senderId?.name||'—'}<br/><span style={{color:'var(--text-muted)',fontSize:'0.72rem'}}>{tx.senderId?.country}</span></td>
                    <td style={{fontSize:'0.82rem'}}>{tx.receiverId?.name||'—'}</td>
                    <td style={{fontSize:'0.78rem',color:'var(--gold)'}}>{tx.agentId?.agentCode||'—'}</td>
                    <td style={{fontWeight:600}}>{sym(tx.currencyFrom)}{tx.amount?.toLocaleString()}</td>
                    <td style={{color:'var(--text-muted)',fontSize:'0.8rem'}}>{tx.currencyFrom!==tx.currencyTo?`${sym(tx.currencyTo)}${tx.convertedAmount?.toLocaleString()}`:'—'}</td>
                    <td style={{color:'#f59e0b',fontSize:'0.8rem'}}>{tx.fee>0?`${sym(tx.currencyFrom)}${tx.fee}`:'—'}</td>
                    <td style={{color:'#c9a84c',fontSize:'0.8rem'}}>{tx.agentCommission>0?`+${tx.agentCommission}`:'—'}</td>
                    <td><span className="status-dot" style={{color:STATUS_C[tx.status]||'#8a8f9e',fontSize:'0.75rem'}}>● {tx.status}</span></td>
                    <td className="tx-date">{fmtDate(tx.timestamp)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.pages>1 && (
        <div className="pagination">
          <button className="page-btn" disabled={pagination.page<=1} onClick={()=>fetchTx(pagination.page-1)}>← Prev</button>
          <span className="page-info">Page {pagination.page} of {pagination.pages}</span>
          <button className="page-btn" disabled={pagination.page>=pagination.pages} onClick={()=>fetchTx(pagination.page+1)}>Next →</button>
        </div>
      )}
    </div>
  );
}

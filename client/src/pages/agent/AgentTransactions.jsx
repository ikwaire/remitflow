import { useEffect, useState } from 'react';
import api from '../../services/api';

const TYPE_META = { agent_deposit:{label:'Cash In',color:'#22c55e',icon:'⊕'}, agent_withdrawal:{label:'Cash Out',color:'#f59e0b',icon:'🏧'} };
const STATUS_C = { completed:'#22c55e', awaiting_agent:'#f59e0b', rejected:'#ef4444', failed:'#ef4444' };

export default function AgentTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({page:1,pages:1,total:0});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchTx = async (page=1) => {
    setLoading(true);
    try { const r = await api.get(`/agent/transactions?page=${page}&limit=20`); setTransactions(r.data.data.transactions); setPagination(r.data.data.pagination); }
    catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchTx(); }, []);

  const filtered = filter==='all' ? transactions : transactions.filter(t=>t.type===filter);
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const sym = cur => cur==='NGN'?'₦':'CFA';

  const totalCommission = filtered.filter(t=>t.status==='completed').reduce((s,t)=>s+(t.agentCommission||0),0);

  return (
    <div className="page">
      <div className="page-header">
        <div><h1 className="page-title">My Transactions</h1><p className="page-sub">{pagination.total} total</p></div>
        <div className="stat-card" style={{minWidth:'180px',textAlign:'center'}}>
          <p className="stat-label">Commission (filtered)</p>
          <p className="stat-value" style={{color:'#c9a84c',fontSize:'1rem'}}>{sym('NGN')}{totalCommission.toFixed(2)}</p>
        </div>
      </div>
      <div className="filter-tabs">
        {['all','agent_deposit','agent_withdrawal'].map(t=>(
          <button key={t} className={`filter-tab ${filter===t?'active':''}`} onClick={()=>setFilter(t)}>
            {t==='all'?'All':t==='agent_deposit'?'Deposits':'Withdrawals'}
          </button>
        ))}
      </div>
      {loading ? <div className="table-loading">Loading…</div> :
        filtered.length===0 ? <div className="table-empty"><span style={{fontSize:40}}>📭</span><p>No transactions</p></div> :
        <div className="tx-table-wrap">
          <table className="tx-table">
            <thead><tr><th>Type</th><th>Customer</th><th>Amount</th><th>Commission</th><th>Status</th><th>Date</th><th>Ref</th></tr></thead>
            <tbody>
              {filtered.map(tx => {
                const m = TYPE_META[tx.type]||{label:tx.type,color:'#8a8f9e',icon:'·'};
                return (
                  <tr key={tx._id}>
                    <td><span className="tx-type-badge" style={{background:`${m.color}20`,color:m.color}}>{m.icon} {m.label}</span></td>
                    <td className="tx-counterparty">{tx.senderId?.name||'—'}<br/><span style={{fontSize:'0.75rem',color:'var(--text-muted)'}}>{tx.senderId?.email}</span></td>
                    <td style={{fontWeight:600}}>{sym(tx.currencyFrom)}{tx.amount?.toLocaleString()}</td>
                    <td style={{color:'#c9a84c'}}>{tx.agentCommission>0?`+${tx.agentCommission}`:'—'}</td>
                    <td><span className="status-dot" style={{color:STATUS_C[tx.status]||'#8a8f9e'}}>● {tx.status}</span></td>
                    <td className="tx-date">{fmtDate(tx.timestamp)}</td>
                    <td className="tx-ref">{tx.reference}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      }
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

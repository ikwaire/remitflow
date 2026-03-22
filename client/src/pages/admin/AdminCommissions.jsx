import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminCommissions() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30');

  const fetchReport = async () => {
    setLoading(true);
    try { const r = await api.get(`/admin/commissions?period=${period}`); setData(r.data.data); }
    catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchReport(); }, [period]);

  const sym = cur => cur==='NGN'?'₦':'CFA';
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric'});

  const s = data?.summary || {};

  return (
    <div className="page">
      <div className="page-header">
        <div><h1 className="page-title">Commission Report</h1><p className="page-sub">{data?.period}</p></div>
        <div className="filter-tabs" style={{marginBottom:0}}>
          {[['7','7 Days'],['30','30 Days'],['90','90 Days'],['365','1 Year']].map(([v,l])=>(
            <button key={v} className={`filter-tab ${period===v?'active':''}`} onClick={()=>setPeriod(v)}>{l}</button>
          ))}
        </div>
      </div>

      {loading ? <div className="table-loading">Loading report…</div> : (
        <>
          {/* Revenue Summary */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'28px'}}>
            <div className="stat-card stat-card--gold">
              <p className="stat-label">Total Revenue</p>
              <p className="stat-value" style={{color:'#c9a84c',fontSize:'1.5rem'}}>₦{s.totalRevenue?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
              <p className="stat-sub">Platform + Agent commissions</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Platform Fees</p>
              <p className="stat-value" style={{color:'var(--gold)'}}>₦{s.platformFees?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
              <p className="stat-sub">1.5% on cross-border sends</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Agent Commissions</p>
              <p className="stat-value" style={{color:'#22c55e'}}>₦{s.agentCommissions?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
              <p className="stat-sub">0.5% on agent operations</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Send Volume</p>
              <p className="stat-value">₦{s.totalSendVolume?.toLocaleString('en-NG',{minimumFractionDigits:2})}</p>
              <p className="stat-sub">{s.sendTransactionCount} transactions</p>
            </div>
          </div>

          {/* Commission rate indicator */}
          <div className="card" style={{marginBottom:'24px',display:'flex',gap:'32px',alignItems:'center'}}>
            <div>
              <p style={{fontSize:'0.75rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.06em',marginBottom:'4px'}}>Effective Fee Rate</p>
              <p style={{fontSize:'1.8rem',fontWeight:700,color:'var(--gold)',fontFamily:"'Playfair Display',serif"}}>
                {s.totalSendVolume > 0 ? ((s.platformFees / s.totalSendVolume) * 100).toFixed(2) : '0.00'}%
              </p>
            </div>
            <div style={{flex:1,height:'4px',background:'var(--border)',borderRadius:'2px',overflow:'hidden'}}>
              <div style={{width:`${Math.min((s.platformFees/(s.totalRevenue||1))*100,100)}%`,height:'100%',background:'var(--gold)',borderRadius:'2px'}}/>
            </div>
            <div style={{textAlign:'right'}}>
              <p style={{fontSize:'0.75rem',color:'var(--text-muted)',marginBottom:'4px'}}>Platform share</p>
              <p style={{fontWeight:700,color:'var(--gold)'}}>{s.totalRevenue>0?((s.platformFees/s.totalRevenue)*100).toFixed(0):0}%</p>
            </div>
          </div>

          {/* Per-Agent Breakdown */}
          {data?.agentBreakdown?.length > 0 && (
            <div className="section">
              <div className="section-header"><h3>Agent Commission Breakdown</h3></div>
              <div className="tx-table-wrap">
                <table className="tx-table">
                  <thead><tr><th>Agent Code</th><th>Agent Name</th><th>Country</th><th>Transactions</th><th>Total Earned</th></tr></thead>
                  <tbody>
                    {data.agentBreakdown.sort((a,b)=>b.totalCommission-a.totalCommission).map((row,i) => (
                      <tr key={i}>
                        <td><span style={{fontFamily:'monospace',color:'var(--gold)',fontWeight:700}}>{row.agent?.agentCode||'—'}</span></td>
                        <td style={{fontWeight:600}}>{row.agent?.name||'—'}</td>
                        <td>{row.agent?.country||'—'}</td>
                        <td style={{textAlign:'center'}}>{row.count}</td>
                        <td style={{color:'#c9a84c',fontWeight:700}}>+₦{row.totalCommission?.toLocaleString('en-NG',{minimumFractionDigits:2})}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recent send transactions */}
          <div className="section" style={{marginTop:'24px'}}>
            <div className="section-header"><h3>Recent Cross-Border Transfers (with fees)</h3></div>
            <div className="tx-table-wrap">
              <table className="tx-table">
                <thead><tr><th>Ref</th><th>Sender</th><th>Country</th><th>Amount</th><th>Currency</th><th>Fee Collected</th><th>Date</th></tr></thead>
                <tbody>
                  {data?.recentSendTransactions?.slice(0,15).map(tx => (
                    <tr key={tx._id}>
                      <td className="tx-ref">{tx.reference}</td>
                      <td>{tx.senderId?.name||'—'}</td>
                      <td>{tx.senderId?.country||'—'}</td>
                      <td style={{fontWeight:600}}>₦{tx.amount?.toLocaleString()}</td>
                      <td>{tx.currencyFrom} → {tx.currencyTo}</td>
                      <td style={{color:'#c9a84c',fontWeight:600}}>+₦{tx.fee?.toFixed(2)}</td>
                      <td className="tx-date">{fmtDate(tx.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

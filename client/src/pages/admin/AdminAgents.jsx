import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminAgents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name:'', email:'', phone:'', password:'', country:'Nigeria', agentLocation:'', commissionRate:'0.005' });
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState({ text:'', type:'success' });

  const fetchAgents = async () => {
    setLoading(true);
    try { const r = await api.get('/admin/agents'); setAgents(r.data.data); }
    catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchAgents(); }, []);

  const showMsg = (text, type='success') => { setMsg({text,type}); setTimeout(()=>setMsg({text:'',type:'success'}),4000); };

  const handleCreate = async (e) => {
    e.preventDefault(); setCreating(true);
    try {
      const r = await api.post('/admin/agents/create', form);
      showMsg(`✓ Agent ${r.data.data.agentCode} created — ${r.data.data.name}`);
      setShowCreate(false);
      setForm({name:'',email:'',phone:'',password:'',country:'Nigeria',agentLocation:'',commissionRate:'0.005'});
      fetchAgents();
    } catch (e) { showMsg(e.response?.data?.message || 'Failed to create agent', 'error'); }
    finally { setCreating(false); }
  };

  const toggleApprove = async (id, name, approved) => {
    try {
      await api.patch(`/admin/agents/${id}/approve`);
      showMsg(`✓ ${name} ${approved ? 'suspended' : 'approved'}`);
      fetchAgents();
    } catch { showMsg('Failed','error'); }
  };

  const toggleFreeze = async (id, name, frozen) => {
    try {
      await api.patch(`/admin/users/${id}/freeze`);
      showMsg(`✓ ${name} ${frozen ? 'unfrozen' : 'frozen'}`);
      fetchAgents();
    } catch { showMsg('Failed','error'); }
  };

  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric'});

  return (
    <div className="page">
      <div className="page-header">
        <div><h1 className="page-title">Agents</h1><p className="page-sub">{agents.length} registered agents</p></div>
        <button className="btn btn--primary" onClick={() => setShowCreate(true)}>+ Create Agent</button>
      </div>

      {msg.text && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}

      {/* Create Agent Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal modal--wide" onClick={e => e.stopPropagation()}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'20px'}}>
              <h3>Create New Agent</h3>
              <button style={{background:'none',border:'none',color:'var(--text-muted)',cursor:'pointer',fontSize:'1.2rem'}} onClick={()=>setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate} className="auth-form">
              <div className="form-row">
                <div className="form-group"><label>Full Name</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Agent Name" required /></div>
                <div className="form-group"><label>Phone</label><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+234..." required /></div>
              </div>
              <div className="form-group"><label>Email</label><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="agent@outlet.com" required /></div>
              <div className="form-row">
                <div className="form-group"><label>Password</label><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Min 6 chars" required /></div>
                <div className="form-group"><label>Country</label>
                  <select value={form.country} onChange={e=>setForm({...form,country:e.target.value})}>
                    {['Nigeria','Benin','Niger'].map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group"><label>Outlet Location</label><input value={form.agentLocation} onChange={e=>setForm({...form,agentLocation:e.target.value})} placeholder="e.g. 14 Broad St, Lagos" required /></div>
              <div className="form-group">
                <label>Commission Rate</label>
                <select value={form.commissionRate} onChange={e=>setForm({...form,commissionRate:e.target.value})}>
                  <option value="0.003">0.3%</option>
                  <option value="0.005">0.5% (default)</option>
                  <option value="0.008">0.8%</option>
                  <option value="0.01">1.0%</option>
                </select>
              </div>
              <div style={{display:'flex',gap:'12px',marginTop:'8px'}}>
                <button type="button" className="btn btn--full" style={{background:'transparent',border:'1px solid var(--border-strong)',color:'var(--text-secondary)'}} onClick={()=>setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary btn--full" disabled={creating}>{creating?<span className="btn-spinner"/>:'Create Agent'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="table-loading">Loading…</div> : agents.length === 0 ? (
        <div className="table-empty">
          <span style={{fontSize:48}}>🏪</span>
          <p>No agents yet</p>
          <button className="btn btn--primary" style={{marginTop:'16px'}} onClick={()=>setShowCreate(true)}>Create First Agent</button>
        </div>
      ) : (
        <div className="tx-table-wrap">
          <table className="tx-table">
            <thead>
              <tr><th>Agent Code</th><th>Name</th><th>Email</th><th>Country</th><th>Location</th><th>Commission</th><th>Transactions</th><th>Earnings</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {agents.map(a => (
                <tr key={a._id}>
                  <td><span style={{fontFamily:'monospace',color:'var(--gold)',fontWeight:700,fontSize:'0.82rem'}}>{a.agentCode}</span></td>
                  <td style={{fontWeight:600}}>{a.name}</td>
                  <td style={{fontSize:'0.82rem'}}>{a.email}</td>
                  <td>{a.country}</td>
                  <td style={{fontSize:'0.8rem',maxWidth:'160px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{a.agentLocation||'—'}</td>
                  <td style={{color:'#c9a84c'}}>{((a.agentCommissionRate||0.005)*100).toFixed(1)}%</td>
                  <td style={{textAlign:'center'}}>{a.transactionCount||0}</td>
                  <td style={{color:'#c9a84c',fontWeight:600}}>+{(a.agentTotalEarnings||0).toLocaleString('en-NG',{minimumFractionDigits:2})}</td>
                  <td>
                    {a.isFrozen ? <span style={{color:'#ef4444',fontSize:'0.78rem'}}>🔒 Frozen</span>
                      : a.isAgentApproved ? <span style={{color:'#22c55e',fontSize:'0.78rem'}}>✓ Active</span>
                      : <span style={{color:'#f59e0b',fontSize:'0.78rem'}}>⏳ Pending</span>}
                  </td>
                  <td style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
                    <button className={`admin-action-btn ${a.isAgentApproved?'freeze':'unfreeze'}`} style={{fontSize:'0.72rem'}} onClick={()=>toggleApprove(a._id,a.name,a.isAgentApproved)}>
                      {a.isAgentApproved?'Suspend':'Approve'}
                    </button>
                    <button className={`admin-action-btn ${a.isFrozen?'unfreeze':'freeze'}`} style={{fontSize:'0.72rem'}} onClick={()=>toggleFreeze(a._id,a.name,a.isFrozen)}>
                      {a.isFrozen?'Unfreeze':'Freeze'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

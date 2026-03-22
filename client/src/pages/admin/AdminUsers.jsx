import { useEffect, useState } from 'react';
import api from '../../services/api';

const KYC_C = { pending:'#f59e0b', verified:'#22c55e', rejected:'#ef4444' };

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kycFilter, setKycFilter] = useState('');
  const [msg, setMsg] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ role:'user' });
      if (search) params.set('search', search);
      if (kycFilter) params.set('kycStatus', kycFilter);
      const r = await api.get(`/admin/users?${params}`);
      setUsers(r.data.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, [kycFilter]);

  const toggleFreeze = async (id, name, frozen) => {
    try {
      await api.patch(`/admin/users/${id}/freeze`);
      setMsg(`✓ ${name}'s account ${frozen ? 'unfrozen' : 'frozen'}`);
      fetchUsers();
      setTimeout(() => setMsg(''), 4000);
    } catch (e) { setMsg('Failed: ' + (e.response?.data?.message || 'Error')); }
  };

  const updateKYC = async (id, name, status) => {
    try {
      await api.patch(`/admin/users/${id}/kyc`, { status });
      setMsg(`✓ ${name}'s KYC updated to ${status}`);
      fetchUsers();
      setTimeout(() => setMsg(''), 4000);
    } catch (e) { setMsg('Failed'); }
  };

  const sym = cur => cur==='NGN'?'₦':'CFA';
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric'});

  return (
    <div className="page">
      <div className="page-header">
        <div><h1 className="page-title">Users</h1><p className="page-sub">{users.length} registered users</p></div>
      </div>
      {msg && <div className="alert alert--success">{msg}</div>}

      <div className="admin-filters">
        <input className="admin-search" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&fetchUsers()} placeholder="Search name or email…" />
        <button className="btn" style={{padding:'10px 16px',background:'var(--bg-card)',border:'1px solid var(--border-strong)',color:'var(--text-secondary)'}} onClick={fetchUsers}>Search</button>
        <div className="filter-tabs" style={{marginBottom:0}}>
          {['','pending','verified','rejected'].map(k=>(
            <button key={k} className={`filter-tab ${kycFilter===k?'active':''}`} onClick={()=>setKycFilter(k)}>
              {k===''?'All KYC':k.charAt(0).toUpperCase()+k.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? <div className="table-loading">Loading…</div> : (
        <div className="tx-table-wrap">
          <table className="tx-table">
            <thead><tr><th>Name</th><th>Email</th><th>Country</th><th>Balance</th><th>KYC</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td style={{fontWeight:600}}>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.country}</td>
                  <td>{sym(u.wallet?.currency)}{(u.wallet?.balance||0).toLocaleString('en-NG',{minimumFractionDigits:2})}</td>
                  <td>
                    <select className="kyc-select" value={u.kycStatus} onChange={e=>updateKYC(u._id,u.name,e.target.value)} style={{color:KYC_C[u.kycStatus],background:'transparent',border:'none',fontSize:'0.8rem',cursor:'pointer'}}>
                      <option value="pending">⏳ pending</option>
                      <option value="verified">✓ verified</option>
                      <option value="rejected">✕ rejected</option>
                    </select>
                  </td>
                  <td><span style={{color:u.isFrozen?'#ef4444':'#22c55e',fontSize:'0.78rem'}}>● {u.isFrozen?'Frozen':'Active'}</span></td>
                  <td className="tx-date">{fmtDate(u.createdAt)}</td>
                  <td>
                    <button className={`admin-action-btn ${u.isFrozen?'unfreeze':'freeze'}`} onClick={()=>toggleFreeze(u._id,u.name,u.isFrozen)}>
                      {u.isFrozen?'Unfreeze':'Freeze'}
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

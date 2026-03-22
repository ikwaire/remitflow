import { useAuth } from '../context/AuthContext';
const KYC_C = { pending:'#f59e0b', verified:'#22c55e', rejected:'#ef4444' };
export default function Profile() {
  const { user, wallet } = useAuth();
  const sym = wallet?.currency === 'NGN' ? '₦' : 'CFA';
  const joined = user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-NG', {year:'numeric',month:'long',day:'numeric'}) : '—';
  return (
    <div className="page">
      <div className="page-header"><h1 className="page-title">My Profile</h1></div>
      <div className="profile-layout">
        <div className="card profile-card">
          <div className="profile-avatar">{user?.name?.[0]?.toUpperCase()}</div>
          <h2 className="profile-name">{user?.name}</h2>
          <p className="profile-email">{user?.email}</p>
          <div className="profile-country-badge">{user?.country}</div>
          <div className="kyc-badge" style={{color:KYC_C[user?.kycStatus]}}>KYC: {user?.kycStatus?.toUpperCase()}</div>
        </div>
        <div className="card profile-details">
          <h3>Account Details</h3>
          <div className="profile-rows">
            {[['Full Name', user?.name],['Email', user?.email],['Phone', user?.phone||'—'],['Country', user?.country],['Currency', wallet?.currency],['Balance', `${sym}${wallet?.balance?.toLocaleString('en-NG',{minimumFractionDigits:2})}`],['Role', user?.role],['Member Since', joined]].map(([l,v]) => (
              <div className="profile-row" key={l}><span>{l}</span><strong>{v}</strong></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

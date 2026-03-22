import { useAuth } from '../context/AuthContext';

export default function Navbar({ onMenuClick }) {
  const { wallet } = useAuth();
  const sym = wallet?.currency === 'NGN' ? '₦' : 'CFA';
  const bal = wallet?.balance !== undefined ? `${sym}${Number(wallet.balance).toLocaleString('en-NG', { minimumFractionDigits: 2 })}` : '—';
  return (
    <header className="navbar">
      <button className="menu-btn" onClick={onMenuClick}><span /><span /><span /></button>
      <div className="navbar-balance">
        <span className="balance-label">Wallet Balance</span>
        <span className="balance-value">{bal}</span>
      </div>
    </header>
  );
}

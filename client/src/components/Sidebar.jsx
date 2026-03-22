import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const userNav = [
  { to: '/dashboard', icon: '◈', label: 'Dashboard' },
  { to: '/send', icon: '↗', label: 'Send Money' },
  { to: '/deposit', icon: '💳', label: 'Deposit' },
  { to: '/withdraw', icon: '🏧', label: 'Withdraw' },
  { to: '/transactions', icon: '≡', label: 'Transactions' },
  { to: '/profile', icon: '◉', label: 'Profile' },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-icon">₦</span>
          <span className="brand-name">Remit<span>Flow</span></span>
        </div>
        <nav className="sidebar-nav">
          {userNav.map(item => (
            <NavLink key={item.to} to={item.to} onClick={onClose}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
              <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info"><p className="user-name">{user?.name}</p><p className="user-country">{user?.country}</p></div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>Sign Out</button>
        </div>
      </aside>
    </>
  );
}

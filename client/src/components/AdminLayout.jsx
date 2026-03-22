import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const adminNav = [
  { to: '/admin', end: true, icon: '◈', label: 'Dashboard' },
  { to: '/admin/users', icon: '👥', label: 'Users' },
  { to: '/admin/agents', icon: '🏪', label: 'Agents' },
  { to: '/admin/transactions', icon: '≡', label: 'Transactions' },
  { to: '/admin/commissions', icon: '💰', label: 'Commission Report' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="app-shell">
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar sidebar--admin ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-icon admin-icon">⚙</span>
          <span className="brand-name">Admin<span>Panel</span></span>
        </div>
        <nav className="sidebar-nav">
          {adminNav.map(item => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
              <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar admin-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info"><p className="user-name">{user?.name}</p><p className="user-country">Administrator</p></div>
          </div>
          <button className="logout-btn" onClick={() => { logout(); navigate('/login'); }}>Sign Out</button>
        </div>
      </aside>
      <div className="main-area">
        <header className="navbar navbar--admin">
          <button className="menu-btn" onClick={() => setOpen(true)}><span /><span /><span /></button>
          <div className="navbar-balance">
            <span className="balance-label">System Administration</span>
            <span className="balance-value" style={{ color: '#a855f7' }}>RemitFlow Admin</span>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}

import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const agentNav = [
  { to: '/agent', end: true, icon: '◈', label: 'Dashboard' },
  { to: '/agent/deposit', icon: '⊕', label: 'Accept Deposit' },
  { to: '/agent/withdrawals', icon: '🏧', label: 'Withdrawals' },
  { to: '/agent/transactions', icon: '≡', label: 'Transactions' },
];

export default function AgentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="app-shell">
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar sidebar--agent ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-icon agent-icon">A</span>
          <span className="brand-name">Agent<span>Portal</span></span>
        </div>
        <div className="agent-code-badge">{user?.agentCode}</div>
        <nav className="sidebar-nav">
          {agentNav.map(item => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
              <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar agent-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info">
              <p className="user-name">{user?.name}</p>
              <p className="user-country">{user?.agentLocation || user?.country}</p>
            </div>
          </div>
          <button className="logout-btn" onClick={() => { logout(); navigate('/login'); }}>Sign Out</button>
        </div>
      </aside>
      <div className="main-area">
        <header className="navbar">
          <button className="menu-btn" onClick={() => setOpen(true)}><span /><span /><span /></button>
          <div className="navbar-balance">
            <span className="balance-label">Agent Portal</span>
            <span className="balance-value" style={{ color: '#22c55e' }}>{user?.agentCode}</span>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}

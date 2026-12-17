import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ScanSearch,
  Store,
  ArrowLeftRight,
  ClipboardCheck,
  BarChart3,
  ShieldCheck,
  LogOut,
  X,
} from 'lucide-react';
import Logo from '../Common/Logo';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/app/dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['supplier', 'buyer', 'manager', 'admin'] },
    { to: '/app/assess', label: 'AI Material Scanner', icon: ScanSearch, roles: ['supplier', 'manager', 'admin', 'buyer'] },
    { to: '/app/marketplace', label: 'Material Exchange', icon: Store, roles: ['supplier', 'buyer', 'manager', 'admin'] },
    { to: '/app/exchanges', label: 'Orders & Claims', icon: ArrowLeftRight, roles: ['supplier', 'buyer', 'manager', 'admin'] },
    { to: '/app/monitoring', label: 'Recovery Monitor', icon: ClipboardCheck, roles: ['manager', 'admin'] },
    { to: '/app/analytics', label: 'Impact & ML Stats', icon: BarChart3, roles: ['supplier', 'buyer', 'manager', 'admin'] },
    { to: '/app/admin', label: 'Admin Console', icon: ShieldCheck, roles: ['admin'] },
  ].filter((item) => item.roles.includes(user?.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <div className={`rb-mobile-backdrop ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`rb-sidebar ${open ? 'open' : ''}`}>
        <div className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom border-secondary border-opacity-25">
          <NavLink to="/" className="text-decoration-none">
            <Logo light size={34} />
          </NavLink>
          <button
            type="button"
            className="btn btn-sm text-white d-lg-none p-1"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-3 pt-3 pb-2">
          <div className="text-uppercase fw-semibold" style={{ fontSize: '0.68rem', color: '#94A3B8', letterSpacing: '0.07em' }}>
            Workspace Navigation
          </div>
        </div>

        <nav className="flex-grow-1 overflow-auto pb-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) => `rb-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-top border-secondary border-opacity-25">
          <div className="rounded-3 p-2 mb-2" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div className="fw-semibold text-white text-truncate" style={{ fontSize: '0.84rem' }}>
              {user?.companyName}
            </div>
            <div className="text-truncate" style={{ fontSize: '0.74rem', color: '#94A3B8' }}>
              {user?.name} · <span className="text-capitalize text-info">{user?.role}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-sm w-100 d-flex align-items-center justify-content-center gap-2 text-light"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

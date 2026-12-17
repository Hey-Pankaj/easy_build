import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Bell, CheckCircle2, AlertTriangle } from 'lucide-react';
import StatusBadge from '../Common/StatusBadge';
import { useAuth } from '../../context/AuthContext';

export default function Topbar({ title, onMenuClick, notifications = [] }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/app/marketplace?search=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm('');
    }
  };

  return (
    <header className="rb-topbar">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-lg-none"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
        <div>
          <h1 className="h6 mb-0 fw-bold" style={{ color: 'var(--rb-navy)' }}>
            {title}
          </h1>
          <div className="d-none d-sm-block" style={{ fontSize: '0.75rem', color: 'var(--rb-muted)' }}>
            {user?.location || 'Regional Operations'}
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-3">
        <form onSubmit={handleSearch} className="d-none d-md-flex position-relative">
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--rb-muted)',
            }}
          />
          <input
            type="search"
            className="form-control form-control-sm ps-4"
            placeholder="Search surplus steel, SKU, city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: 240, borderRadius: 8, background: '#F8FAFC' }}
          />
        </form>

        <div className="position-relative">
          <button
            type="button"
            className="btn btn-sm btn-light border position-relative rounded-circle p-2"
            onClick={() => setShowNotes((prev) => !prev)}
            aria-label="Notifications"
          >
            <Bell size={16} color="#0F2744" />
            {notifications.length > 0 && (
              <span
                className="position-absolute top-0 start-100 translate-middle badge rounded-pill"
                style={{ backgroundColor: 'var(--rb-orange)', fontSize: '0.62rem' }}
              >
                {notifications.length}
              </span>
            )}
          </button>

          {showNotes && (
            <div
              className="rb-card position-absolute end-0 mt-2 p-3"
              style={{ width: 310, zIndex: 1050, boxShadow: '0 10px 30px rgba(15,39,68,0.14)' }}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold small" style={{ color: 'var(--rb-navy)' }}>
                  Action Notifications
                </span>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none"
                  onClick={() => setShowNotes(false)}
                >
                  Close
                </button>
              </div>
              {notifications.length === 0 ? (
                <div className="small text-muted py-2">All queues are caught up.</div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="btn btn-sm text-start border rounded-3 p-2 bg-light d-flex align-items-start gap-2"
                      onClick={() => {
                        setShowNotes(false);
                        navigate(n.link);
                      }}
                    >
                      {n.tone === 'orange' ? (
                        <AlertTriangle size={16} className="text-warning flex-shrink-0 mt-1" />
                      ) : (
                        <CheckCircle2 size={16} className="text-success flex-shrink-0 mt-1" />
                      )}
                      <span className="small text-dark">{n.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="d-none d-sm-block">
          <StatusBadge value={user?.role} />
        </div>
      </div>
    </header>
  );
}

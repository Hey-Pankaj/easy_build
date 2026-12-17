import React, { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import api from '../../services/api';

export default function AppLayout({ title, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/analytics/dashboard')
      .then((res) => {
        if (active && res.data?.notifications) {
          setNotifications(res.data.notifications);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [title]);

  return (
    <div className="rb-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="rb-main">
        <Topbar
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
          notifications={notifications}
        />
        <main className="rb-content">{children}</main>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Users, LogOut, Bell, User, ChevronDown, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { chatService } from '../../services/api';
import { getSocket } from '../../services/socket';

const AppLayout = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const pageTitle = {
    '/dashboard': 'Dashboard',
    '/projects': 'Projets',
    '/users': 'Utilisateurs',
    '/profile': 'Mon Profil',
  }[location.pathname] || 'TaskFlow';

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await chatService.getNotifications({ unreadOnly: true });
        setUnreadCount(data.unreadCount || 0);
      } catch {}
    };
    load();

    const socket = getSocket();
    if (socket) {
      socket.on('notification', () => setUnreadCount(c => c + 1));
      return () => socket.off('notification');
    }
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/projects',  icon: FolderKanban,    label: 'Projets' },
    ...(isAdmin ? [{ to: '/users', icon: Users, label: 'Utilisateurs' }] : []),
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          Task<span>Flow</span>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">Navigation</div>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}>
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </div>

        <div className="sidebar-bottom">
          <NavLink to="/profile" className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}>
            <User size={16} />
            {user?.username}
          </NavLink>
          <button onClick={handleLogout} className="sidebar-item btn-ghost w-full" style={{ background: 'none', border: 'none', width: '100%' }}>
            <LogOut size={16} />
            Déconnexion
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{pageTitle}</h1>
          <div className="topbar-actions">
            <button className="btn btn-ghost btn-icon relative" onClick={() => navigate('/profile')}>
              <Bell size={18} />
              {unreadCount > 0 && <span className="notif-dot" />}
            </button>

            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowUserMenu(v => !v)}
              >
                <div className="task-avatar" style={{ width: 24, height: 24, fontSize: 10 }}>
                  {user?.username?.[0]?.toUpperCase()}
                </div>
                {user?.username}
                <span className={`badge badge-${user?.role}`} style={{ fontSize: 10 }}>{user?.role}</span>
                <ChevronDown size={12} />
              </button>
              {showUserMenu && (
                <div style={{
                  position: 'absolute', right: 0, top: '110%', zIndex: 200,
                  background: 'var(--bg-card)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)', padding: 8, minWidth: 160,
                  boxShadow: 'var(--shadow-lg)',
                }}>
                  <button className="sidebar-item w-full" onClick={() => { navigate('/profile'); setShowUserMenu(false); }}>
                    <Settings size={14} /> Mon Profil
                  </button>
                  <div className="divider" />
                  <button className="sidebar-item btn-ghost w-full" style={{ border: 'none', background: 'none', color: 'var(--danger)' }} onClick={handleLogout}>
                    <LogOut size={14} /> Déconnexion
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;

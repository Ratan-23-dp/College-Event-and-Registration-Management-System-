import React from 'react';
import {
  LayoutGrid,
  Calendar,
  Users,
  Bell,
  Settings,
  GraduationCap,
  LogOut,
  Briefcase,
  KeyRound,
} from 'lucide-react';
import { getUserInitials } from '../utils/formatters';

export default function Sidebar({ user, activeTab, onSelectTab, unreadCount, onLogout }) {
  const isStaff = user?.role === 'organizer' || user?.role === 'admin';
  const dashboardLabel =
    user?.role === 'admin'
      ? 'Admin Dashboard'
      : user?.role === 'organizer'
      ? 'Organizer Dashboard'
      : 'Student Dashboard';

  const navItems = [
    { id: 'dashboard', label: dashboardLabel, icon: LayoutGrid },
    { id: 'browse', label: 'Browse Events', icon: Calendar },
    ...(user?.role === 'student'
      ? [{ id: 'registrations', label: 'My Registrations', icon: Users }]
      : []),
    ...(isStaff
      ? [{ id: 'organizer', label: 'Manage Events', icon: Briefcase }]
      : []),
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
    { id: 'profile', label: 'Profile', icon: Settings },
    { id: 'change-password', label: 'Change Password', icon: KeyRound },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="brand-box">
          <div className="brand-icon">
            <GraduationCap size={21} />
          </div>
          <div>
            <div className="brand-title">College Events</div>
            <div className="brand-subtitle">Student System</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => onSelectTab(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="user-pill">
          <div className="user-pill-left">
            <div className="user-avatar">
              {getUserInitials(user?.name, user?.username)}
            </div>
            <div className="user-meta">
              <div className="user-name" title={user?.username || user?.name}>
                {user?.username || user?.name}
              </div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}

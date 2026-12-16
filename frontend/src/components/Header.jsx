import React from 'react';
import { Bell } from 'lucide-react';

export default function Header({ user, activeTab, unreadCount, onOpenNotifications }) {
  const titleByTab = {
    dashboard:
      user?.role === 'admin'
        ? 'Admin Dashboard'
        : user?.role === 'organizer'
        ? 'Organizer Dashboard'
        : 'Student Dashboard',
    browse: 'Browse Events',
    registrations: 'My Registrations',
    organizer: 'Manage Events',
    notifications: 'Notifications',
    profile: 'Account Profile',
    'change-password': 'Change Password',
  };

  const displayName = user?.username || user?.name || 'User';

  return (
    <header className="top-header">
      <div>
        <h1 className="header-title">{titleByTab[activeTab] || 'Dashboard'}</h1>
        <p className="header-subtitle">
          Welcome, {displayName}.
        </p>
      </div>

      <div className="header-actions">
        <span className="role-chip">{user?.role}</span>
        <button
          type="button"
          className="notif-trigger"
          onClick={onOpenNotifications}
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell size={18} />
          {unreadCount > 0 && <span className="notif-dot" />}
        </button>
      </div>
    </header>
  );
}

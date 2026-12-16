import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { formatReadableDate } from '../utils/formatters';

export default function NotificationsPage({ notifications, onMarkRead, onMarkAllRead }) {
  return (
    <section className="section-card">
      <div className="section-header">
        <h2 className="section-title">
          <Bell size={18} />
          Notifications
        </h2>
        {notifications.some((n) => !n.read) && (
          <button type="button" className="btn btn-secondary" onClick={onMarkAllRead}>
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="alert" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          You are all caught up! No notifications yet.
        </div>
      ) : (
        <div className="event-list">
          {notifications.map((n) => (
            <div
              key={n._id}
              className="event-card"
              style={{
                background: n.read ? '#ffffff' : '#f0fdf4',
                borderColor: n.read ? '#e2e8f0' : '#bbf7d0',
              }}
            >
              <div>
                <div className="event-title-row">
                  <strong style={{ fontSize: '15px' }}>{n.title}</strong>
                  {!n.read && <span className="pill pill-neutral">New</span>}
                </div>
                <p className="event-desc" style={{ marginBottom: '6px' }}>
                  {n.message}
                </p>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {formatReadableDate(n.createdAt)}
                </span>
              </div>
              {!n.read && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onMarkRead(n._id)}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

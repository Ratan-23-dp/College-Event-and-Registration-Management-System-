import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, MapPin, Clock, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatReadableDate } from '../utils/formatters';

export default function MyRegistrationsPage({ refreshSignal, onCancelById, busyId }) {
  const [statusFilter, setStatusFilter] = useState('registered');
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMyRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/registrations/my?status=${statusFilter}`);
      setRegistrations(data.registrations || []);
    } catch (_err) {
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, refreshSignal]);

  useEffect(() => {
    loadMyRegistrations();
  }, [loadMyRegistrations]);

  return (
    <section className="section-card">
      <div className="section-header" style={{ flexWrap: 'wrap' }}>
        <h2 className="section-title">
          <Users size={18} />
          My Event Registrations
        </h2>

        <div className="tabs">
          {[
            { id: 'registered', label: 'Active' },
            { id: 'cancelled', label: 'Cancelled' },
            { id: 'all', label: 'All' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${statusFilter === tab.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="header-subtitle">Loading your registrations...</p>
      ) : registrations.length === 0 ? (
        <div className="alert" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          You have no {statusFilter === 'all' ? '' : statusFilter} event registrations.
        </div>
      ) : (
        <div className="event-list">
          {registrations.map((reg) => {
            const ev = reg.event;
            if (!ev) return null;
            const isBusy = busyId === reg._id;
            return (
              <div key={reg._id} className="event-card">
                <div className="event-info">
                  <div className="event-title-row">
                    <h3 className="event-title">{ev.title}</h3>
                    <span
                      className={`pill ${
                        reg.status === 'cancelled'
                          ? 'pill-cancelled'
                          : ev.isPast
                          ? 'pill-past'
                          : 'pill-neutral'
                      }`}
                    >
                      {reg.status === 'cancelled'
                        ? 'Registration Cancelled'
                        : ev.isPast
                        ? 'Completed'
                        : 'Confirmed'}
                    </span>
                  </div>
                  <p className="event-desc">{ev.description}</p>
                  <div className="event-meta-row" style={{ marginBottom: 0 }}>
                    <span className="event-meta-item">
                      <Calendar size={14} /> {formatReadableDate(ev.date)}
                    </span>
                    <span className="event-meta-item">
                      <Clock size={14} /> {ev.timeDisplay}
                    </span>
                    <span className="event-meta-item">
                      <MapPin size={14} /> {ev.venue}
                    </span>
                    <span className="event-meta-item">
                      Registered on {formatReadableDate(reg.registeredAt)}
                    </span>
                  </div>
                </div>

                <div className="event-card-right" style={{ minWidth: '170px' }}>
                  <span className="organizer-by">by {ev.organizerName}</span>
                  {reg.canCancel && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={isBusy}
                      onClick={() => onCancelById(reg._id)}
                    >
                      {isBusy ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import { X, Search, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatReadableDate } from '../utils/formatters';

export default function AttendeesModal({ event, onClose }) {
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAttendees = useCallback(async (query) => {
    if (!event?._id) return;
    setLoading(true);
    setError('');
    try {
      const qs = query ? `?search=${encodeURIComponent(query)}` : '';
      const res = await apiRequest(`/events/${event._id}/registrations${qs}`);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load attendees');
    } finally {
      setLoading(false);
    }
  }, [event]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAttendees(search);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, fetchAttendees]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: '760px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Registered Students — {event?.title}</h2>
            <p className="header-subtitle">
              Track seats, registration status, and search attendees by name or email.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {data?.summary && (
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: '16px' }}>
            <div className="stat-card" style={{ padding: '14px 16px' }}>
              <div>
                <div className="stat-label">Total Registered</div>
                <div className="stat-value" style={{ fontSize: '22px' }}>
                  {data.summary.totalRegistrations} / {data.summary.maxCapacity}
                </div>
              </div>
              <div className="stat-icon blue">
                <Users size={18} />
              </div>
            </div>
            <div className="stat-card" style={{ padding: '14px 16px' }}>
              <div>
                <div className="stat-label">Available Seats</div>
                <div className="stat-value" style={{ fontSize: '22px' }}>
                  {data.summary.availableSeats}
                </div>
              </div>
            </div>
            <div className="stat-card" style={{ padding: '14px 16px' }}>
              <div>
                <div className="stat-label">Registration Status</div>
                <div className="stat-value" style={{ fontSize: '18px', textTransform: 'capitalize' }}>
                  {data.summary.registrationStatus?.replace('_', ' ')}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="filter-bar">
          <div className="input-wrap">
            <Search size={16} className="input-icon" />
            <input
              className="input with-icon"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search registered students by name or email..."
            />
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p className="header-subtitle">Loading attendees...</p>
        ) : !data?.registrations?.length ? (
          <div className="alert" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            No matching registered students found.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Email</th>
                  <th>Student ID</th>
                  <th>Department</th>
                  <th>Registered On</th>
                </tr>
              </thead>
              <tbody>
                {data.registrations.map((reg) => (
                  <tr key={reg._id}>
                    <td>
                      <strong>{reg.student?.name}</strong>
                    </td>
                    <td>{reg.student?.email}</td>
                    <td>{reg.student?.rollNumber || reg.student?.studentId || '—'}</td>
                    <td>{reg.student?.department || '—'}</td>
                    <td>{formatReadableDate(reg.registeredAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

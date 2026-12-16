import React from 'react';
import { Plus, Users, Edit3, Ban } from 'lucide-react';
import StatCards from '../components/StatCards';
import { formatReadableDate } from '../utils/formatters';

export default function OrganizerDashboardPage({
  user,
  organizerSummary,
  managedEvents,
  onCreateEvent,
  onEditEvent,
  onCancelEvent,
  onViewAttendees,
}) {
  return (
    <div>
      <StatCards user={user} organizerSummary={organizerSummary} />

      <section className="section-card">
        <div className="section-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="section-title">Managed Events & Seat Tracking</h2>
            <p className="header-subtitle">
              Create, update, cancel events, and inspect registered student rosters.
            </p>
          </div>
          <button type="button" className="btn btn-emerald" onClick={onCreateEvent}>
            <Plus size={16} /> Create Event
          </button>
        </div>

        {managedEvents.length === 0 ? (
          <div className="alert" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            You have not created any events yet. Click "Create Event" to get started.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date & Venue</th>
                  <th>Status</th>
                  <th>Seats (Reg / Cap)</th>
                  <th>Available</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {managedEvents.map((ev) => (
                  <tr key={ev._id}>
                    <td>
                      <strong>{ev.title}</strong>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        {ev.category} &bull; Deadline: {formatReadableDate(ev.registrationDeadline)}
                      </div>
                    </td>
                    <td>
                      <div>{formatReadableDate(ev.date)}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{ev.venue}</div>
                    </td>
                    <td>
                      <span
                        className={`pill ${
                          ev.registrationStatus === 'cancelled'
                            ? 'pill-cancelled'
                            : ev.registrationStatus === 'full'
                            ? 'pill-full'
                            : ev.registrationStatus === 'completed'
                            ? 'pill-past'
                            : 'pill-neutral'
                        }`}
                        style={{ textTransform: 'capitalize' }}
                      >
                        {ev.registrationStatus?.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <strong>{ev.registeredCount}</strong> / {ev.maxCapacity}
                    </td>
                    <td>{ev.availableSeats}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => onViewAttendees(ev)}
                        >
                          <Users size={14} /> Attendees
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => onEditEvent(ev)}
                        >
                          <Edit3 size={14} /> Edit
                        </button>
                        {ev.status === 'active' && !ev.isPast && (
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => onCancelEvent(ev)}
                          >
                            <Ban size={14} /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

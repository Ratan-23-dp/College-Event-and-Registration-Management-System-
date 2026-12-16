import React, { useState, useEffect } from 'react';
import { X, Calendar, MapPin, Clock, Users } from 'lucide-react';
import { formatReadableDate } from '../utils/formatters';

function toLocalDateTimeInput(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function EventModal({
  mode, // 'view' | 'create' | 'edit'
  event,
  user,
  onClose,
  onSave,
  onRegister,
  onCancelRegistration,
}) {
  const isForm = mode === 'create' || mode === 'edit';

  const [form, setForm] = useState({
    title: '',
    description: '',
    venue: '',
    category: 'Technology',
    level: 'All Levels',
    tags: '',
    date: '',
    timeDisplay: '10:00 AM - 4:00 PM',
    registrationDeadline: '',
    maxCapacity: 50,
    learningHours: 4,
    isFeatured: true,
    organizerName: user?.name || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode === 'edit' && event) {
      setForm({
        title: event.title || '',
        description: event.description || '',
        venue: event.venue || '',
        category: event.category || 'Technology',
        level: event.level || 'All Levels',
        tags: Array.isArray(event.tags) ? event.tags.join(', ') : '',
        date: toLocalDateTimeInput(event.date),
        timeDisplay: event.timeDisplay || '10:00 AM - 4:00 PM',
        registrationDeadline: toLocalDateTimeInput(event.registrationDeadline),
        maxCapacity: event.maxCapacity || 50,
        learningHours: event.learningHours ?? 4,
        isFeatured: Boolean(event.isFeatured),
        organizerName: event.organizerName || user?.name || '',
      });
    } else if (mode === 'create') {
      const nextWeek = new Date(Date.now() + 7 * 86400000);
      const deadline = new Date(Date.now() + 5 * 86400000);
      setForm((prev) => ({
        ...prev,
        date: toLocalDateTimeInput(nextWeek),
        registrationDeadline: toLocalDateTimeInput(deadline),
        organizerName: user?.name || '',
      }));
    }
  }, [mode, event, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSave({
        ...form,
        date: new Date(form.date).toISOString(),
        registrationDeadline: new Date(form.registrationDeadline).toISOString(),
        maxCapacity: Number(form.maxCapacity),
        learningHours: Number(form.learningHours),
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {mode === 'create'
                ? 'Create New Event'
                : mode === 'edit'
                ? 'Update Event'
                : event?.title}
            </h2>
            {mode === 'view' && event && (
              <p className="header-subtitle">Organized by {event.organizerName}</p>
            )}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {isForm ? (
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-field full">
              <label className="form-label">Event Title</label>
              <input
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Blockchain Technology Workshop"
              />
            </div>

            <div className="form-field full">
              <label className="form-label">Description</label>
              <textarea
                className="textarea"
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what participants will learn or experience..."
              />
            </div>

            <div className="form-field">
              <label className="form-label">Venue</label>
              <input
                className="input"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Tech Lab A"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Category</label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="Technology">Technology</option>
                <option value="Cultural">Cultural</option>
                <option value="Workshop">Workshop</option>
                <option value="Career">Career</option>
                <option value="Academic">Academic</option>
                <option value="Sports">Sports</option>
                <option value="General">General</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Event Date & Time</label>
              <input
                type="datetime-local"
                className="input"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Registration Deadline</label>
              <input
                type="datetime-local"
                className="input"
                required
                value={form.registrationDeadline}
                onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Time Display</label>
              <input
                className="input"
                value={form.timeDisplay}
                onChange={(e) => setForm({ ...form, timeDisplay: e.target.value })}
                placeholder="10:00 AM - 4:00 PM"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Maximum Capacity</label>
              <input
                type="number"
                min={1}
                className="input"
                required
                value={form.maxCapacity}
                onChange={(e) => setForm({ ...form, maxCapacity: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Level</label>
              <select
                className="select"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
              >
                <option value="All Levels">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Learning Hours</label>
              <input
                type="number"
                min={0}
                className="input"
                value={form.learningHours}
                onChange={(e) => setForm({ ...form, learningHours: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label className="form-label">Tags (comma separated)</label>
              <input
                className="input"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="Blockchain, Web3, Smart Contracts"
              />
            </div>

            <div className="form-field full" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
              <input
                id="isFeaturedCheckbox"
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              />
              <label htmlFor="isFeaturedCheckbox" className="form-label" style={{ margin: 0 }}>
                Feature on Student Dashboard
              </label>
            </div>

            <div
              className="form-field full"
              style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}
            >
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : mode === 'create' ? 'Create Event' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : event ? (
          <div>
            <p style={{ color: '#334155', lineHeight: 1.6, marginTop: 0 }}>{event.description}</p>

            <div className="event-meta-row" style={{ marginBottom: '18px' }}>
              <span className="event-meta-item">
                <Calendar size={15} /> {formatReadableDate(event.date)}
              </span>
              <span className="event-meta-item">
                <Clock size={15} /> {event.timeDisplay}
              </span>
              <span className="event-meta-item">
                <MapPin size={15} /> {event.venue}
              </span>
              <span className="event-meta-item">
                <Users size={15} /> {event.registeredCount}/{event.maxCapacity} registered ({event.availableSeats} seats left)
              </span>
            </div>

            <div className="alert" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <strong>Registration Deadline:</strong> {formatReadableDate(event.registrationDeadline)} &bull;{' '}
              <strong>Status:</strong> {event.registrationStatus?.replace('_', ' ')}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Close
              </button>
              {user?.role === 'student' && event.isRegistered && !event.isPast && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    onCancelRegistration(event);
                    onClose();
                  }}
                >
                  Cancel Registration
                </button>
              )}
              {user?.role === 'student' && !event.isRegistered && event.canRegister && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onRegister(event._id);
                    onClose();
                  }}
                >
                  Register Now
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

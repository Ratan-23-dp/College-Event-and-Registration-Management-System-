import React from 'react';
import { Calendar, Clock, MapPin, Star, Users, CheckCircle2, Edit3 } from 'lucide-react';
import {
  formatEventDate,
  formatCountdown,
  getEventMonogram,
} from '../utils/formatters';

export default function EventCard({
  event,
  user,
  onRegister,
  onCancelRegistration,
  onOpenDetails,
  onEdit,
  onViewAttendees,
  busyId,
}) {
  const monogram = getEventMonogram(event.title, event.category);
  const categorySlug = (event.category || '').toLowerCase();
  const isBusy = busyId === event._id;
  const isStudent = user?.role === 'student';

  const renderActionButton = () => {
    if (event.status === 'cancelled') {
      return (
        <button type="button" className="btn btn-secondary" disabled>
          Cancelled
        </button>
      );
    }

    if (event.isPast) {
      return (
        <button type="button" className="btn btn-secondary" onClick={() => onOpenDetails(event)}>
          Completed
        </button>
      );
    }

    if (isStudent) {
      if (event.isRegistered) {
        return (
          <button
            type="button"
            className="btn btn-registered"
            disabled={isBusy}
            onClick={() => onCancelRegistration && onCancelRegistration(event)}
            title="Click to cancel your registration"
          >
            <CheckCircle2 size={15} />
            {isBusy ? 'Updating...' : 'Registered'}
          </button>
        );
      }

      if (event.registrationStatus === 'full') {
        return (
          <button type="button" className="btn btn-secondary" disabled>
            Event Full
          </button>
        );
      }

      if (event.registrationStatus === 'deadline_passed') {
        return (
          <button type="button" className="btn btn-secondary" disabled>
            Deadline Passed
          </button>
        );
      }

      return (
        <button
          type="button"
          className="btn btn-primary"
          disabled={isBusy}
          onClick={() => onRegister(event._id)}
        >
          {isBusy ? 'Registering...' : 'Register Now'}
        </button>
      );
    }

    if (event.canManage) {
      return (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onViewAttendees && onViewAttendees(event)}
          >
            Attendees ({event.registeredCount})
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onEdit && onEdit(event)}
          >
            <Edit3 size={14} /> Manage
          </button>
        </div>
      );
    }

    return (
      <button type="button" className="btn btn-secondary" onClick={() => onOpenDetails(event)}>
        View Details
      </button>
    );
  };

  return (
    <article className="event-card">
      <div className="event-card-left">
        <div className={`event-monogram ${categorySlug}`}>{monogram}</div>

        <div className="event-info">
          <div className="event-title-row">
            <h3 className="event-title" onClick={() => onOpenDetails(event)}>
              {event.title}
            </h3>
            {event.status === 'cancelled' && (
              <span className="pill pill-cancelled">Cancelled</span>
            )}
            {event.status === 'active' && event.isFull && !event.isPast && (
              <span className="pill pill-full">Full</span>
            )}
            {event.isPast && <span className="pill pill-past">Past Event</span>}
          </div>

          <p className="event-desc">{event.description}</p>

          <div className="event-meta-row">
            <span className="event-meta-item">
              <Calendar size={14} />
              {formatEventDate(event.date)}
            </span>
            <span className="event-meta-item">
              <Clock size={14} />
              {event.timeDisplay || '10:00 AM - 4:00 PM'}
            </span>
            <span className="event-meta-item">
              <MapPin size={14} />
              {event.venue}
            </span>
          </div>

          <div className="event-badges-row">
            <span className="pill pill-neutral">{event.category || 'General'}</span>
            <span className="pill pill-outline">{event.level || 'All Levels'}</span>
            <span className="pill pill-rating">
              <Star size={13} fill="#eab308" color="#eab308" />
              {Number(event.rating || 4.8).toFixed(1)}
            </span>
          </div>

          {Array.isArray(event.tags) && event.tags.length > 0 && (
            <div className="event-tags-row">
              {event.tags.map((tag) => (
                <span key={tag} className="pill-tag">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="event-card-right">
        <span className="organizer-by">by {event.organizerName || 'College Organizer'}</span>
        <div className="event-right-bottom">
          <span className="capacity-text" title="Registered / Maximum Capacity">
            <Users size={14} />
            {event.registeredCount}/{event.maxCapacity}
          </span>
          <span className="countdown-text" title="Time remaining until registration deadline">
            <Clock size={14} />
            {event.isPast ? 'Ended' : formatCountdown(event.registrationDeadline)}
          </span>
          {renderActionButton()}
        </div>
      </div>
    </article>
  );
}

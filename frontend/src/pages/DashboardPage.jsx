import React from 'react';
import { Calendar } from 'lucide-react';
import StatCards from '../components/StatCards';
import HeroBanner from '../components/HeroBanner';
import EventCard from '../components/EventCard';

export default function DashboardPage({
  user,
  stats,
  organizerSummary,
  events,
  upcomingCount,
  onRegister,
  onCancelRegistration,
  onOpenDetails,
  onEditEvent,
  onViewAttendees,
  onNavigate,
  busyId,
}) {
  const featuredEvents = events.filter((e) => e.isFeatured && !e.isPast);
  const displayedEvents = featuredEvents.length > 0 ? featuredEvents : events.filter((e) => !e.isPast).slice(0, 5);

  return (
    <div>
      <StatCards user={user} stats={stats} organizerSummary={organizerSummary} />

      <HeroBanner upcomingCount={upcomingCount} />

      <section className="section-card">
        <div className="section-header">
          <h2 className="section-title">
            <Calendar size={18} color="#475569" />
            Featured Events
          </h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('browse')}
          >
            View All Events
          </button>
        </div>

        {displayedEvents.length === 0 ? (
          <p className="header-subtitle">No featured upcoming events right now.</p>
        ) : (
          <div className="event-list">
            {displayedEvents.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                user={user}
                onRegister={onRegister}
                onCancelRegistration={onCancelRegistration}
                onOpenDetails={onOpenDetails}
                onEdit={onEditEvent}
                onViewAttendees={onViewAttendees}
                busyId={busyId}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

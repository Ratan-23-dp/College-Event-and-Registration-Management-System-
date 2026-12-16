import React, { useState, useEffect, useCallback } from 'react';
import { Search, Calendar } from 'lucide-react';
import { apiRequest } from '../api/client';
import EventCard from '../components/EventCard';

export default function BrowseEventsPage({
  user,
  refreshSignal,
  onRegister,
  onCancelRegistration,
  onOpenDetails,
  onEditEvent,
  onViewAttendees,
  busyId,
}) {
  const [timeframe, setTimeframe] = useState('upcoming');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [date, setDate] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('timeframe', timeframe);
      if (search.trim()) params.set('search', search.trim());
      if (category && category !== 'All') params.set('category', category);
      if (date) params.set('date', date);
      const data = await apiRequest(`/events?${params.toString()}`);
      setEvents(data.events || []);
    } catch (_err) {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [timeframe, search, category, date, refreshSignal]);

  useEffect(() => {
    const t = setTimeout(loadEvents, 180);
    return () => clearTimeout(t);
  }, [loadEvents]);

  return (
    <section className="section-card">
      <div className="section-header" style={{ flexWrap: 'wrap' }}>
        <h2 className="section-title">
          <Calendar size={18} />
          Explore Campus Events
        </h2>

        <div className="tabs">
          {[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past' },
            { id: 'all', label: 'All Events' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${timeframe === tab.id ? 'active' : ''}`}
              onClick={() => setTimeframe(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-bar">
        <div className="input-wrap">
          <Search size={16} className="input-icon" />
          <input
            className="input with-icon"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title, venue, tags, or organizer..."
          />
        </div>

        <div style={{ width: '170px' }}>
          <select
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Technology">Technology</option>
            <option value="Cultural">Cultural</option>
            <option value="Workshop">Workshop</option>
            <option value="Career">Career</option>
            <option value="Academic">Academic</option>
            <option value="Sports">Sports</option>
          </select>
        </div>

        <div style={{ width: '170px' }}>
          <input
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            title="Filter by event date"
          />
        </div>

        {(search || category !== 'All' || date) && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setDate('');
            }}
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <p className="header-subtitle">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="alert" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          No events match your current filters.
        </div>
      ) : (
        <div className="event-list">
          {events.map((event) => (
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
  );
}

import React from 'react';
import { Zap } from 'lucide-react';

export default function HeroBanner({ upcomingCount = 5 }) {
  return (
    <section className="hero-banner">
      <div>
        <h2 className="hero-title">College Events</h2>
        <p className="hero-subtitle">
          View and register for campus events
        </p>
        <div className="hero-pills">
          <span className="hero-pill">
            {upcomingCount} New {upcomingCount === 1 ? 'Event' : 'Events'} This Week
          </span>
        </div>
      </div>

      <div className="hero-emblem" aria-hidden="true">
        <Zap size={34} strokeWidth={2.2} />
      </div>
    </section>
  );
}

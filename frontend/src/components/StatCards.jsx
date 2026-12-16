import React from 'react';
import { Calendar, Award, BookOpen, Star } from 'lucide-react';

export default function StatCards({ user, stats, organizerSummary }) {
  if (user?.role === 'organizer' || user?.role === 'admin') {
    const cards = [
      {
        label: 'Managed Events',
        value: organizerSummary?.totalEvents ?? 0,
        icon: Calendar,
        tone: 'blue',
      },
      {
        label: 'Upcoming Events',
        value: organizerSummary?.upcomingEvents ?? 0,
        icon: Award,
        tone: 'green',
      },
      {
        label: 'Total Registrations',
        value: organizerSummary?.totalRegistrations ?? 0,
        icon: BookOpen,
        tone: 'orange',
      },
      {
        label: 'Available Seats',
        value: organizerSummary?.availableSeats ?? 0,
        icon: Star,
        tone: 'purple',
      },
    ];

    return (
      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="stat-card">
              <div>
                <div className="stat-label">{card.label}</div>
                <div className="stat-value">{card.value}</div>
              </div>
              <div className={`stat-icon ${card.tone}`}>
                <Icon size={21} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const cards = [
    {
      label: 'Registered Events',
      value: stats?.registeredEvents ?? 0,
      icon: Calendar,
      tone: 'blue',
    },
    {
      label: 'Completed Events',
      value: stats?.completedEvents ?? 0,
      icon: Award,
      tone: 'green',
    },
    {
      label: 'Learning Hours',
      value: `${stats?.learningHours ?? 0}h`,
      icon: BookOpen,
      tone: 'orange',
    },
    {
      label: 'Certificates',
      value: stats?.certificates ?? 0,
      icon: Star,
      tone: 'purple',
    },
  ];

  return (
    <div className="stats-grid">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="stat-card">
            <div>
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{card.value}</div>
            </div>
            <div className={`stat-icon ${card.tone}`}>
              <Icon size={21} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

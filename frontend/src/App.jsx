import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiRequest } from './api/client';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import EventModal from './components/EventModal';
import AttendeesModal from './components/AttendeesModal';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import BrowseEventsPage from './pages/BrowseEventsPage';
import MyRegistrationsPage from './pages/MyRegistrationsPage';
import OrganizerDashboardPage from './pages/OrganizerDashboardPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function MainApp() {
  const { user, stats, loading, logout, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [events, setEvents] = useState([]);
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [managedEvents, setManagedEvents] = useState([]);
  const [organizerSummary, setOrganizerSummary] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [busyId, setBusyId] = useState(null);

  const [eventModal, setEventModal] = useState(null); // { mode: 'view'|'create'|'edit', event }
  const [attendeesEvent, setAttendeesEvent] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setActiveTab('dashboard');
  }, [user?._id]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!user) return;
    try {
      const [eventsRes, notifRes] = await Promise.all([
        apiRequest('/events?timeframe=all'),
        apiRequest('/notifications'),
      ]);
      setEvents(eventsRes.events || []);
      setUpcomingCount(eventsRes.summary?.upcoming || 0);
      setNotifications(notifRes.notifications || []);
      setUnreadCount(notifRes.unreadCount || 0);

      if (user.role === 'organizer' || user.role === 'admin') {
        const orgRes = await apiRequest('/organizer/dashboard');
        setManagedEvents(orgRes.events || []);
        setOrganizerSummary(orgRes.summary || null);
      } else {
        setManagedEvents([]);
        setOrganizerSummary(null);
      }
    } catch (_err) {
      // ignore transient errors
    }
  }, [user]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData, refreshSignal]);

  const triggerRefresh = async () => {
    setRefreshSignal((s) => s + 1);
    await refreshProfile();
  };

  const handleRegister = async (eventId) => {
    setBusyId(eventId);
    try {
      const res = await apiRequest(`/events/${eventId}/register`, { method: 'POST' });
      notify(res.message || 'Registered for event!', 'success');
      await triggerRefresh();
    } catch (err) {
      notify(err.message || 'Registration failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelEventRegistration = async (event) => {
    if (!event?.myRegistrationId) return;
    setBusyId(event._id);
    try {
      const res = await apiRequest(`/registrations/${event.myRegistrationId}`, {
        method: 'DELETE',
      });
      notify(res.message || 'Registration cancelled', 'success');
      await triggerRefresh();
    } catch (err) {
      notify(err.message || 'Cancellation failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelRegistrationById = async (regId) => {
    setBusyId(regId);
    try {
      const res = await apiRequest(`/registrations/${regId}`, { method: 'DELETE' });
      notify(res.message || 'Registration cancelled', 'success');
      await triggerRefresh();
    } catch (err) {
      notify(err.message || 'Cancellation failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEvent = async (payload) => {
    if (eventModal?.mode === 'edit' && eventModal?.event?._id) {
      await apiRequest(`/events/${eventModal.event._id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      notify('Event updated successfully', 'success');
    } else {
      await apiRequest('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      notify('Event created successfully', 'success');
    }
    await triggerRefresh();
  };

  const handleCancelEvent = async (event) => {
    if (!window.confirm(`Cancel "${event.title}"? Registered students will be notified.`)) {
      return;
    }
    try {
      await apiRequest(`/events/${event._id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: 'Cancelled by organizer' }),
      });
      notify('Event cancelled', 'success');
      await triggerRefresh();
    } catch (err) {
      notify(err.message || 'Failed to cancel event', 'error');
    }
  };

  const handleMarkNotificationRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      await loadWorkspaceData();
    } catch (_err) {
      // noop
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      await loadWorkspaceData();
    } catch (_err) {
      // noop
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      notify(err.message || 'The server could not end this session', 'error');
    }
  };

  const selectTab = (tab) => {
    const allowedTabs = ['dashboard', 'browse', 'notifications', 'profile', 'change-password'];
    if (user.role === 'student') allowedTabs.push('registrations');
    if (user.role === 'organizer' || user.role === 'admin') allowedTabs.push('organizer');
    setActiveTab(allowedTabs.includes(tab) ? tab : 'dashboard');
  };

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          Loading...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        activeTab={activeTab}
        onSelectTab={selectTab}
        unreadCount={unreadCount}
        onLogout={handleLogout}
      />

      <div className="main-area">
        <Header
          user={user}
          activeTab={activeTab}
          unreadCount={unreadCount}
          onOpenNotifications={() => selectTab('notifications')}
        />

        <main className="page-content">
          {activeTab === 'dashboard' && user.role === 'admin' && (
            <AdminDashboardPage
              events={events}
              onNavigate={selectTab}
              onNotify={notify}
              refreshSignal={refreshSignal}
            />
          )}

          {activeTab === 'dashboard' && user.role === 'organizer' && (
            <OrganizerDashboardPage
              user={user}
              organizerSummary={organizerSummary}
              managedEvents={managedEvents}
              onCreateEvent={() => setEventModal({ mode: 'create', event: null })}
              onEditEvent={(ev) => setEventModal({ mode: 'edit', event: ev })}
              onCancelEvent={handleCancelEvent}
              onViewAttendees={(ev) => setAttendeesEvent(ev)}
            />
          )}

          {activeTab === 'dashboard' && user.role === 'student' && (
            <DashboardPage
              user={user}
              stats={stats}
              organizerSummary={organizerSummary}
              events={events}
              upcomingCount={upcomingCount}
              onRegister={handleRegister}
              onCancelRegistration={handleCancelEventRegistration}
              onOpenDetails={(ev) => setEventModal({ mode: 'view', event: ev })}
              onEditEvent={(ev) => setEventModal({ mode: 'edit', event: ev })}
              onViewAttendees={(ev) => setAttendeesEvent(ev)}
              onNavigate={selectTab}
              busyId={busyId}
            />
          )}

          {activeTab === 'browse' && (
            <BrowseEventsPage
              user={user}
              refreshSignal={refreshSignal}
              onRegister={handleRegister}
              onCancelRegistration={handleCancelEventRegistration}
              onOpenDetails={(ev) => setEventModal({ mode: 'view', event: ev })}
              onEditEvent={(ev) => setEventModal({ mode: 'edit', event: ev })}
              onViewAttendees={(ev) => setAttendeesEvent(ev)}
              busyId={busyId}
            />
          )}

          {activeTab === 'registrations' && user.role === 'student' && (
            <MyRegistrationsPage
              refreshSignal={refreshSignal}
              onCancelById={handleCancelRegistrationById}
              busyId={busyId}
            />
          )}

          {activeTab === 'organizer' &&
            (user.role === 'organizer' || user.role === 'admin') && (
              <OrganizerDashboardPage
                user={user}
                organizerSummary={organizerSummary}
                managedEvents={managedEvents}
                onCreateEvent={() => setEventModal({ mode: 'create', event: null })}
                onEditEvent={(ev) => setEventModal({ mode: 'edit', event: ev })}
                onCancelEvent={handleCancelEvent}
                onViewAttendees={(ev) => setAttendeesEvent(ev)}
              />
            )}

          {activeTab === 'notifications' && (
            <NotificationsPage
              notifications={notifications}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllRead}
            />
          )}

          {activeTab === 'profile' && <ProfilePage onNotify={notify} />}
          {activeTab === 'change-password' && <ChangePasswordPage onNotify={notify} />}
        </main>
      </div>

      {eventModal && (
        <EventModal
          mode={eventModal.mode}
          event={eventModal.event}
          user={user}
          onClose={() => setEventModal(null)}
          onSave={handleSaveEvent}
          onRegister={handleRegister}
          onCancelRegistration={handleCancelEventRegistration}
        />
      )}

      {attendeesEvent && (
        <AttendeesModal event={attendeesEvent} onClose={() => setAttendeesEvent(null)} />
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

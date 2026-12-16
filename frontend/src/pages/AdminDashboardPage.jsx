import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, ClipboardList, UserCheck, Users } from 'lucide-react';
import { apiRequest } from '../api/client';

const emptyOrganizerForm = {
  name: '',
  email: '',
  password: '',
  role: 'organizer',
  collegeName: '',
  department: '',
  course: '',
  semester: '',
  rollNumber: '',
};

export default function AdminDashboardPage({ events, onNavigate, onNotify, refreshSignal }) {
  const [users, setUsers] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [form, setForm] = useState(emptyOrganizerForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usersData, registrationsData] = await Promise.all([
        apiRequest('/auth/users'),
        apiRequest('/admin/registrations'),
      ]);
      setUsers(usersData.users || []);
      setRegistrations(registrationsData.registrations || []);
    } catch (err) {
      setError(err.message || 'Could not load admin information');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, refreshSignal]);

  const createUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiRequest('/auth/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm(emptyOrganizerForm);
      onNotify(`${form.role === 'organizer' ? 'Organizer' : 'Student'} account created`, 'success');
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Could not create organizer account');
    } finally {
      setSaving(false);
    }
  };

  const updateUser = async (user, updates) => {
    try {
      await apiRequest(`/auth/users/${user._id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      onNotify('User updated', 'success');
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Could not update user');
    }
  };

  const saveUserDetails = async (user) => {
    try {
      await apiRequest(`/auth/users/${user._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: user.name,
          email: user.email,
          department: user.department,
        }),
      });
      onNotify('User details updated', 'success');
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Could not update user details');
    }
  };

  const editUser = (id, field, value) => {
    setUsers((currentUsers) =>
      currentUsers.map((user) => user._id === id ? { ...user, [field]: value } : user)
    );
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Delete the account for ${user.name}?`)) return;
    try {
      await apiRequest(`/auth/users/${user._id}`, { method: 'DELETE' });
      onNotify('User deleted', 'success');
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Could not delete user');
    }
  };

  return (
    <div>
      <section className="stats-grid">
        {[
          { label: 'Users', value: users.length, icon: Users, tone: 'blue' },
          { label: 'Events', value: events.length, icon: Calendar, tone: 'purple' },
          { label: 'Registrations', value: registrations.length, icon: ClipboardList, tone: 'orange' },
          { label: 'Active Users', value: users.filter((user) => user.isActive).length, icon: UserCheck, tone: 'green' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div className="stat-card" key={label}>
            <div>
              <div className="stat-label">{label}</div>
              <div className="stat-value">{value}</div>
            </div>
            <div className={`stat-icon ${tone}`} aria-hidden="true">
              <Icon size={20} />
            </div>
          </div>
        ))}
      </section>

      <section className="section-card admin-section dashboard-intro">
        <div className="section-header">
          <div>
            <h2 className="section-title">Manage your campus</h2>
            <p className="header-subtitle">Manage accounts, events, and registrations.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('organizer')}>
            Manage Events
          </button>
        </div>
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="section-card admin-section">
        <h2 className="section-title">Create User Account</h2>
        <form className="form-grid admin-form" onSubmit={createUser}>
          <div className="form-field">
            <label className="form-label">Role</label>
            <select
              className="select"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="organizer">Organizer</option>
              <option value="student">Student</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Full Name</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="input"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Department</label>
            <input
              className="input"
              required={form.role === 'student'}
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </div>
          {form.role === 'student' && (
            <>
              <div className="form-field">
                <label className="form-label">College Name</label>
                <input
                  className="input"
                  required
                  value={form.collegeName}
                  onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Course</label>
                <input
                  className="input"
                  required
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Semester</label>
                <select
                  className="select"
                  required
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                >
                  <option value="">Select semester</option>
                  {Array.from({ length: 12 }, (_, index) => index + 1).map((semester) => (
                    <option key={semester} value={semester}>{semester}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Enrollment / Roll Number</label>
                <input
                  className="input"
                  required
                  value={form.rollNumber}
                  onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                />
              </div>
            </>
          )}
          <div className="form-field">
            <label className="form-label">Temporary Password</label>
            <input
              type="password"
              className="input"
              minLength={8}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="form-field full admin-submit">
            <button type="submit" className="btn btn-emerald" disabled={saving}>
              {saving ? 'Creating...' : `Create ${form.role === 'organizer' ? 'Organizer' : 'Student'}`}
            </button>
          </div>
        </form>
        <p className="header-subtitle">
          Passwords need an uppercase letter, lowercase letter, number, and symbol.
        </p>
      </section>

      <section className="section-card admin-section">
        <h2 className="section-title">User Accounts</h2>
        {loading ? (
          <p className="header-subtitle">Loading accounts...</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td>
                      <input
                        className="input admin-user-input"
                        value={user.name}
                        onChange={(e) => editUser(user._id, 'name', e.target.value)}
                        aria-label={`Name for ${user.email}`}
                      />
                    </td>
                    <td>
                      <input
                        type="email"
                        className="input admin-user-input"
                        value={user.email}
                        onChange={(e) => editUser(user._id, 'email', e.target.value)}
                        aria-label={`Email for ${user.name}`}
                      />
                    </td>
                    <td>
                      {user.role === 'student' ? (
                        <select
                          className="select admin-role-select"
                          value={user.role}
                          onChange={(e) => updateUser(user, { role: e.target.value })}
                          aria-label={`Role for ${user.name}`}
                        >
                          <option value="student">Student</option>
                          <option value="organizer">Organizer</option>
                        </select>
                      ) : (
                        user.role
                      )}
                    </td>
                    <td>{user.isActive ? 'Active' : 'Inactive'}</td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => saveUserDetails(user)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={user.role === 'admin'}
                          onClick={() => updateUser(user, { isActive: !user.isActive })}
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={user.role === 'admin'}
                          onClick={() => deleteUser(user)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="section-card admin-section">
        <h2 className="section-title">All Registrations</h2>
        {loading ? (
          <p className="header-subtitle">Loading registrations...</p>
        ) : registrations.length === 0 ? (
          <p className="header-subtitle">There are no registrations yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Event</th>
                  <th>Registered</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((registration) => (
                  <tr key={registration._id}>
                    <td>{registration.student?.name || 'Deleted account'}</td>
                    <td>{registration.student?.email || '-'}</td>
                    <td>{registration.event?.title || 'Deleted event'}</td>
                    <td>{registration.registeredAt ? new Date(registration.registeredAt).toLocaleDateString() : '-'}</td>
                    <td>{registration.status}</td>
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

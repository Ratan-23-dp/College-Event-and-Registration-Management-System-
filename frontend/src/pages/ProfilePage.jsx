import React, { useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage({ onNotify }) {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    department: user?.department || '',
    collegeName: user?.collegeName || '',
    course: user?.course || '',
    semester: user?.semester || '',
    rollNumber: user?.rollNumber || user?.studentId || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      onNotify('Profile updated successfully', 'success');
    } catch (err) {
      onNotify(err.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="section-card" style={{ maxWidth: '640px' }}>
      <div className="section-header">
        <h2 className="section-title">
          <UserIcon size={18} />
          Profile & Account Details
        </h2>
        <span className="role-chip">{user?.role}</span>
      </div>

      <form onSubmit={handleSubmit} className="form-grid">
        <div className="form-field full">
          <label className="form-label">Email Address</label>
          <input className="input" value={user?.email || ''} disabled />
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
          <label className="form-label">Username</label>
          <input
            className="input"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="form-label">Department</label>
          <input
            className="input"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />
        </div>

        {user?.role === 'student' && (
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

        <div className="form-field full" style={{ alignItems: 'flex-end', marginTop: '8px' }}>
          <button type="submit" className="btn btn-emerald" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </section>
  );
}

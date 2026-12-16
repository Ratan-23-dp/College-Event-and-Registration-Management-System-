import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ChangePasswordPage({ onNotify }) {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      onNotify('New password and confirm password must match', 'error');
      return;
    }

    setSaving(true);
    try {
      const result = await changePassword(form);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      onNotify(result.message, 'success');
    } catch (err) {
      onNotify(err.message || 'Could not change password', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="section-card" style={{ maxWidth: '640px' }}>
      <div className="section-header">
        <h2 className="section-title">
          <KeyRound size={18} />
          Change Password
        </h2>
      </div>
      <p className="header-subtitle">
        Use at least 8 characters with uppercase and lowercase letters, a number, and a symbol.
      </p>
      <form onSubmit={handleSubmit} className="form-grid">
        <div className="form-field full">
          <label className="form-label">Current Password</label>
          <input
            type="password"
            className="input"
            autoComplete="current-password"
            required
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">New Password</label>
          <input
            type="password"
            className="input"
            autoComplete="new-password"
            minLength={8}
            required
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Confirm New Password</label>
          <input
            type="password"
            className="input"
            autoComplete="new-password"
            minLength={8}
            required
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
        </div>
        <div className="form-field full" style={{ alignItems: 'flex-end' }}>
          <button type="submit" className="btn btn-emerald" disabled={saving}>
            {saving ? 'Saving...' : 'Change Password'}
          </button>
        </div>
      </form>
    </section>
  );
}

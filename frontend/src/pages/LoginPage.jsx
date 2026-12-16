import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const createEmptyForm = () => ({
  name: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  collegeName: '',
  department: '',
  course: '',
  semester: '',
  rollNumber: '',
});

export default function LoginPage() {
  const { login, registerStudent } = useAuth();
  const [loginRole, setLoginRole] = useState('student');
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState(createEmptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignup) {
        const result = await registerStudent(form);
        setIsSignup(false);
        setSuccess(result.message || 'Account created. You can now sign in.');
        setForm({ ...form, password: '', confirmPassword: '' });
      } else {
        await login(form.email, form.password, loginRole);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand-box" style={{ borderBottom: 'none', paddingBottom: '8px', marginBottom: '12px' }}>
          <div className="brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <div className="brand-title">College Event System</div>
            <div className="brand-subtitle">College Event & Registration Management</div>
          </div>
        </div>

        <div className="tabs auth-role-tabs" aria-label="Choose account type">
          {['student', 'organizer', 'admin'].map((role) => (
            <button
              key={role}
              type="button"
              className={`tab-btn ${loginRole === role ? 'active' : ''}`}
              aria-pressed={loginRole === role}
              onClick={() => {
                setLoginRole(role);
                setIsSignup(false);
                setForm(createEmptyForm());
                setError('');
                setSuccess('');
              }}
            >
              {role[0].toUpperCase() + role.slice(1)}
            </button>
          ))}
        </div>

        <h2 style={{ margin: '0 0 6px', fontSize: '20px' }}>
          {isSignup ? 'Create Student Account' : `${loginRole[0].toUpperCase()}${loginRole.slice(1)} Login`}
        </h2>
        <p className="header-subtitle" style={{ marginBottom: '18px' }}>
          {isSignup
            ? 'Register as a student to browse and join upcoming campus events.'
            : loginRole === 'student'
            ? 'Sign in to your student account or register as a new student.'
            : `Sign in with your ${loginRole} account.`}
        </p>

        {success && <div className="alert alert-success">{success}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form
          onSubmit={handleSubmit}
          autoComplete={isSignup ? 'off' : 'on'}
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          {isSignup && (
            <>
              <div className="form-field">
                <label className="form-label">Full Name</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder=""
                />
              </div>
            </>
          )}

          <div className="form-field">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="input"
              name={isSignup ? 'student-registration-email' : 'email'}
              autoComplete={isSignup ? 'off' : 'username'}
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          {isSignup && (
            <>
              <div className="form-field">
                <label className="form-label">College Name</label>
                <input
                  className="input"
                  required
                  maxLength={150}
                  value={form.collegeName}
                  onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                />
              </div>
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">Department</label>
                  <input
                    className="input"
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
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
              </div>
            </>
          )}

          <div className="form-field">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          {isSignup && (
            <div className="form-field">
              <label className="form-label">Confirm Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={8}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              />
            </div>
          )}

          <button type="submit" className="btn btn-emerald" disabled={loading} style={{ marginTop: '4px', padding: '11px' }}>
            {loading ? 'Please wait...' : isSignup ? 'Register Student Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '14px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
          {loginRole === 'student' && (
            <>
              {isSignup ? 'Already have an account?' : 'New student?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsSignup(!isSignup);
                  setForm(createEmptyForm());
                  setError('');
                  setSuccess('');
                }}
                style={{
                  border: 'none',
                  background: 'none',
                  color: '#059669',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {isSignup ? 'Sign in instead' : 'Register here'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../providers';

const AuthModeTabs = ({ active }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '4px' }}>
    <Link
      to="/login"
      className={`kz-btn ${active === 'login' ? 'kz-btn-primary' : ''}`}
      style={{ textAlign: 'center' }}
    >
      Login
    </Link>
    <Link
      to="/register"
      className={`kz-btn ${active === 'register' ? 'kz-btn-primary' : ''}`}
      style={{ textAlign: 'center' }}
    >
      Sign Up
    </Link>
  </div>
);

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/profile';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kz-container kz-main" style={{ maxWidth: '460px' }}>
      <form onSubmit={handleSubmit} className="kz-panel" style={{ display: 'grid', gap: '14px' }}>
        <AuthModeTabs active="login" />
        <h1 className="kz-section-title" style={{ fontSize: '1.5rem' }}>Login to KIZORA</h1>
        {error && <div className="kz-alert kz-alert-error">{error}</div>}
        <input
          type="text"
          className="kz-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email or username"
          required
        />
        <input
          type="password"
          className="kz-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          required
        />
        <button type="submit" className="kz-btn kz-btn-primary" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--kz-text-muted)' }}>
          New to KIZORA?{' '}
          <Link to="/register" className="kz-link-more">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
};

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register({ username, displayName: displayName.trim() || username, email, password });
      navigate('/profile/create', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kz-container kz-main" style={{ maxWidth: '460px' }}>
      <form onSubmit={handleSubmit} className="kz-panel" style={{ display: 'grid', gap: '14px' }}>
        <AuthModeTabs active="register" />
        <h1 className="kz-section-title" style={{ fontSize: '1.5rem' }}>Sign Up for KIZORA</h1>
        {error && <div className="kz-alert kz-alert-error">{error}</div>}
        <input
          type="text"
          className="kz-input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username (min 3 characters)"
          minLength={3}
          required
        />
        <input
          type="text"
          className="kz-input"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Display name (optional)"
          maxLength={60}
        />
        <input
          type="email"
          className="kz-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          required
        />
        <input
          type="password"
          className="kz-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min 6 characters)"
          minLength={6}
          required
        />
        <button type="submit" className="kz-btn kz-btn-primary" disabled={loading}>
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--kz-text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" className="kz-link-more">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
};

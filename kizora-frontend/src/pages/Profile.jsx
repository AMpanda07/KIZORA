import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useTheme, useWatchlist } from '../providers';
import { apiFetch } from '../utils/api';

const Profile = () => {
  const { user, updateProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { items } = useWatchlist();
  const [displayName, setDisplayName] = useState(user?.displayName || user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [hideSpoilers, setHideSpoilers] = useState(user?.preferences?.hideSpoilers ?? true);
  const [myReviews, setMyReviews] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName || user.username || '');
    setBio(user.bio || '');
    setHideSpoilers(user.preferences?.hideSpoilers ?? true);
    apiFetch(`/api/reviews?userId=${encodeURIComponent(user.id)}`)
      .then((d) => setMyReviews(d.reviews || []))
      .catch(() => {});
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await updateProfile({
        displayName,
        bio,
        preferences: { theme, hideSpoilers },
      });
      setMessage('Profile saved.');
    } catch (err) {
      setMessage(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="kz-container kz-main">
      <div className="kz-section-head">
        <h1 className="kz-section-title" style={{ fontSize: '1.85rem' }}>
          {user?.displayName || user?.username}
        </h1>
        <button type="button" className="kz-btn kz-btn-danger" onClick={logout}>
          Logout
        </button>
      </div>

      <div className="kz-rating-box">
        <div className="kz-rating-pill">
          <strong>{myReviews.length}</strong>
          <span>Published Reviews</span>
        </div>
        <div className="kz-rating-pill">
          <strong>{items.length}</strong>
          <span>Watchlist Items</span>
        </div>
      </div>

      {message && <div className="kz-alert">{message}</div>}

      <form onSubmit={handleSave} className="kz-panel kz-section" style={{ display: 'grid', gap: '14px', maxWidth: '640px' }}>
        <h2 className="kz-section-title">Profile &amp; Preferences</h2>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--kz-text-muted)', marginBottom: '4px' }}>
            Display Name
          </label>
          <input className="kz-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--kz-text-muted)', marginBottom: '4px' }}>
            Bio
          </label>
          <textarea className="kz-textarea" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} />
        </div>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={hideSpoilers} onChange={(e) => setHideSpoilers(e.target.checked)} />
            Hide spoilers by default
          </label>

          <select className="kz-select" style={{ width: 'auto' }} value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="dark">Dark Theme</option>
            <option value="light">Light Theme</option>
          </select>
        </div>

        <button type="submit" className="kz-btn kz-btn-primary" disabled={saving} style={{ justifySelf: 'start' }}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      <section className="kz-section">
        <h2 className="kz-section-title" style={{ marginBottom: '14px' }}>Your Reviews</h2>
        {myReviews.length === 0 ? (
          <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>You haven&apos;t published any reviews yet.</div>
        ) : (
          <div className="kz-grid-wide">
            {myReviews.map((r) => (
              <Link key={r._id} to={`/${r.mediaType}/${r.mediaId}`} className="kz-panel" style={{ display: 'grid', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{r.mediaTitle}</strong>
                  <span className="kz-badge">★ {r.rating}/10</span>
                </div>
                {r.headline && <span style={{ fontSize: '0.88rem', color: 'var(--kz-text-muted)' }}>{r.headline}</span>}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Profile;

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth, useTheme, useWatchlist } from '../providers';
import { apiFetch } from '../utils/api';
import PosterImage from '../components/common/PosterImage';
import ProfileFormFields from '../components/profile/ProfileFormFields';
import '../styles/profile.css';

const TABS = [
  { id: 'reviews', label: 'Reviews' },
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'collections', label: 'Collections' },
  { id: 'activity', label: 'Activity' },
  { id: 'about', label: 'About' },
];

function formatJoinDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

const Profile = () => {
  const { username: routeUsername } = useParams();
  const { user, updateProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { items: ownerWatchlist, removeItem } = useWatchlist();

  const isOwner = !routeUsername || (user && routeUsername.toLowerCase() === String(user.username).toLowerCase());

  const [publicProfile, setPublicProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [visitorWatchlist, setVisitorWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('reviews');
  const [reviewSort, setReviewSort] = useState('newest');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [shareMsg, setShareMsg] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setEditing(false);

    if (isOwner && user) {
      setPublicProfile(user);
      apiFetch(`/api/reviews?userId=${encodeURIComponent(user.id)}`, { signal: controller.signal })
        .then((d) => setReviews(Array.isArray(d.reviews) ? d.reviews : []))
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    } else if (routeUsername) {
      apiFetch(`/api/auth/users/${encodeURIComponent(routeUsername)}`, { signal: controller.signal })
        .then((d) => {
          setPublicProfile(d.profile || null);
          setReviews(Array.isArray(d.reviews) ? d.reviews : []);
          setVisitorWatchlist(Array.isArray(d.watchlist) ? d.watchlist : []);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message || 'Profile not found.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    return () => controller.abort();
  }, [routeUsername, isOwner, user]);

  const profile = isOwner ? user : publicProfile;
  const watchlist = isOwner ? ownerWatchlist : visitorWatchlist;

  const avgRating = useMemo(() => {
    if (!reviews.length) return null;
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return Number((sum / reviews.length).toFixed(1));
  }, [reviews]);

  const sortedReviews = useMemo(() => {
    const copy = [...reviews];
    copy.sort((a, b) => {
      if (reviewSort === 'highest') return (b.rating || 0) - (a.rating || 0);
      if (reviewSort === 'lowest') return (a.rating || 0) - (b.rating || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return copy;
  }, [reviews, reviewSort]);

  const activityItems = useMemo(() => {
    const revEvents = reviews.map((r) => ({
      id: `rev-${r._id}`,
      type: 'review',
      text: `Reviewed ${r.mediaTitle} (${r.rating}/10)`,
      to: `/${r.mediaType}/${r.mediaId}`,
      date: r.createdAt,
    }));
    const listEvents = watchlist.map((l) => ({
      id: `list-${l._id || l.mediaId}`,
      type: 'watchlist',
      text: `Added ${l.title} to Watchlist`,
      to: `/${l.mediaType}/${l.mediaId}`,
      date: l.updatedAt || l.createdAt,
    }));
    return [...revEvents, ...listEvents]
      .filter((e) => e.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 12);
  }, [reviews, watchlist]);

  const handleShareProfile = async () => {
    if (!profile) return;
    const url = `${window.location.origin}/profile/${encodeURIComponent(profile.username)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${profile.username} on KIZORA`, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareMsg('Profile link copied!');
        setTimeout(() => setShareMsg(''), 2500);
      }
    } catch {
      /* ignore share cancel */
    }
  };

  const handleSaveEdit = async (values) => {
    setSaving(true);
    setEditError('');
    try {
      await updateProfile({
        username: values.username,
        displayName: values.displayName,
        avatar: values.avatar,
        bio: values.bio,
        favoriteGenres: values.favoriteGenres,
        preferredLanguage: values.preferredLanguage,
        profileCompleted: true,
        preferences: { theme: values.theme },
      });
      setTheme(values.theme);
      setEditing(false);
    } catch (err) {
      setEditError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="kzp-page">
        <div className="kz-container" style={{ paddingTop: '28px' }}>
          <div className="kz-skeleton" style={{ height: '220px', marginBottom: '20px' }} />
          <div className="kz-skeleton" style={{ height: '140px' }} />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="kzp-page">
        <div className="kz-container kz-main">
          <div className="kz-alert kz-alert-error">{error || 'Profile not found.'}</div>
          <Link to="/" className="kz-btn">
            ← Back Home
          </Link>
        </div>
      </div>
    );
  }

  const joinDateLabel = formatJoinDate(profile.createdAt);
  const initial = (profile.displayName || profile.username || 'K').slice(0, 1).toUpperCase();

  return (
    <div className="kzp-page">
      {/* Section A: Cover */}
      <div className="kzp-cover">
        <div className="kzp-cover-scrim" />
      </div>

      <div className="kz-container">
        {/* Section B: Profile Identity */}
        <div className="kzp-identity-bar">
          <div className="kzp-identity-left">
            <div className="kzp-profile-avatar">
              {profile.avatar ? <img src={profile.avatar} alt={profile.username} /> : initial}
            </div>
            <div>
              <h1 style={{ margin: '0 0 4px', fontFamily: 'Outfit, sans-serif', fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}>
                {profile.username}
              </h1>
              {profile.bio && (
                <p style={{ margin: '0 0 6px', color: 'var(--p-muted)', fontSize: '0.92rem', maxWidth: '520px' }}>
                  {profile.bio}
                </p>
              )}
              {joinDateLabel && (
                <span style={{ fontSize: '0.8rem', color: 'var(--p-muted)' }}>
                  Joined {joinDateLabel}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            {isOwner && (
              <button
                type="button"
                className="kz-btn"
                style={{ borderColor: 'var(--p-crimson)', color: 'var(--p-crimson-hi)' }}
                onClick={() => setEditing((prev) => !prev)}
              >
                {editing ? 'Cancel Edit' : 'Edit Profile'}
              </button>
            )}
            <button type="button" className="kz-btn" onClick={handleShareProfile} aria-label="Share profile" title="Share Profile">
              Share
            </button>
            {isOwner && (
              <button type="button" className="kz-btn kz-btn-danger" onClick={logout}>
                Logout
              </button>
            )}
            {shareMsg && <span style={{ fontSize: '0.8rem', color: 'var(--p-crimson-hi)', fontWeight: 700 }}>{shareMsg}</span>}
          </div>
        </div>

        {/* Owner Edit Form */}
        {isOwner && editing && (
          <section className="kzp-form-card" style={{ marginBottom: '26px' }}>
            <div className="kzp-form-head">
              <h2 style={{ margin: 0, fontFamily: 'Outfit, sans-serif', fontSize: '1.25rem' }}>Edit Profile</h2>
            </div>
            <ProfileFormFields
              userId={user?.id}
              initialValues={{
                username: profile.username || '',
                avatar: profile.avatar || '',
                bio: profile.bio || '',
                favoriteGenres: profile.favoriteGenres || [],
                preferredLanguage: profile.preferredLanguage || 'English',
                theme: profile.preferences?.theme || theme || 'dark',
              }}
              submitLabel="Save Changes"
              submitting={saving}
              error={editError}
              onSubmit={handleSaveEdit}
            />
          </section>
        )}

        {/* Section C: 4 Statistics Cards */}
        <div className="kzp-stats-row">
          <button type="button" className="kzp-stat-card" onClick={() => setActiveTab('reviews')}>
            <span style={{ color: 'var(--p-crimson-hi)', fontSize: '1.2rem' }}>★</span>
            <div>
              <strong style={{ display: 'block', fontSize: '1.25rem', fontFamily: 'Outfit, sans-serif' }}>{reviews.length}</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--p-muted)' }}>Reviews</span>
            </div>
          </button>

          <button type="button" className="kzp-stat-card" onClick={() => setActiveTab('reviews')}>
            <span style={{ color: 'var(--p-crimson-hi)', fontSize: '1.2rem' }}>☆</span>
            <div>
              <strong style={{ display: 'block', fontSize: '1.25rem', fontFamily: 'Outfit, sans-serif' }}>
                {avgRating !== null ? `${avgRating}/10` : '—'}
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--p-muted)' }}>Avg Rating</span>
            </div>
          </button>

          <button type="button" className="kzp-stat-card" onClick={() => setActiveTab('watchlist')}>
            <span style={{ color: 'var(--p-crimson-hi)', fontSize: '1.2rem' }}>🔖</span>
            <div>
              <strong style={{ display: 'block', fontSize: '1.25rem', fontFamily: 'Outfit, sans-serif' }}>{watchlist.length}</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--p-muted)' }}>Watchlist</span>
            </div>
          </button>

          <div className="kzp-stat-card" style={{ cursor: 'default' }}>
            <span style={{ color: 'var(--p-muted)', fontSize: '1.2rem' }}>👥</span>
            <div>
              <strong style={{ display: 'block', fontSize: '1.1rem', fontFamily: 'Outfit, sans-serif' }}>—</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--p-muted)' }}>Followers (Unavailable)</span>
            </div>
          </div>
        </div>

        {/* Section D: Tabs */}
        <div className="kzp-tabs-bar" role="tablist" aria-label="Profile sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`kzp-tab-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Main Content + Right Sidebar */}
        <div className="kzp-body-grid">
          <div>
            {activeTab === 'reviews' && (
              <section className="kzp-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '10px', flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontFamily: 'Outfit, sans-serif', fontSize: '1.2rem' }}>
                    {isOwner ? 'My Reviews' : `${profile.username}'s Reviews`}
                  </h2>
                  <select
                    className="kzp-select"
                    style={{ width: 'auto' }}
                    value={reviewSort}
                    onChange={(e) => setReviewSort(e.target.value)}
                    aria-label="Sort reviews"
                  >
                    <option value="newest">Most Recent</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                  </select>
                </div>

                {sortedReviews.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--p-muted)' }}>No reviews published yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '12px' }}>
                    {sortedReviews.map((r) => (
                      <article key={r._id} className="kzp-review-item">
                        {r.mediaPoster && (
                          <Link to={`/${r.mediaType}/${r.mediaId}`} className="kzp-review-poster">
                            <PosterImage src={r.mediaPoster} alt={r.mediaTitle} title={r.mediaTitle} />
                          </Link>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                            <Link to={`/${r.mediaType}/${r.mediaId}`} style={{ fontWeight: 700, fontSize: '1rem' }}>
                              {r.mediaTitle}
                            </Link>
                            <span style={{ color: 'var(--p-crimson-hi)', fontWeight: 800 }}>★ {r.rating}/10</span>
                          </div>
                          {r.headline && <strong style={{ display: 'block', fontSize: '0.88rem', marginTop: '4px' }}>{r.headline}</strong>}
                          {r.content && (
                            <p style={{ margin: '6px 0', fontSize: '0.85rem', color: 'var(--p-muted)' }}>
                              {r.content.slice(0, 180)}{r.content.length > 180 ? '...' : ''}
                            </p>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--p-muted)' }}>
                            <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                            <span>♥ {r.likesCount || 0} • Helpful {r.helpfulCount || 0}</span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'watchlist' && (
              <section className="kzp-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h2 style={{ margin: 0, fontFamily: 'Outfit, sans-serif', fontSize: '1.2rem' }}>
                    {isOwner ? 'My Watchlist' : 'Watchlist'}
                  </h2>
                  {isOwner && (
                    <Link to="/watchlist" style={{ color: 'var(--p-crimson-hi)', fontSize: '0.84rem', fontWeight: 700 }}>
                      See All →
                    </Link>
                  )}
                </div>

                {watchlist.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--p-muted)' }}>No saved movies or anime yet.</p>
                ) : (
                  <div className="kzp-watchlist-strip">
                    {watchlist.map((item) => (
                      <div key={`${item.mediaType}-${item.mediaId}`} className="kz-card" style={{ background: 'var(--p-card)' }}>
                        <Link to={`/${item.mediaType}/${item.mediaId}`} className="kz-card-media">
                          <PosterImage src={item.poster} alt={item.title} title={item.title} />
                        </Link>
                        <div className="kz-card-body">
                          <Link to={`/${item.mediaType}/${item.mediaId}`} className="kz-card-title">
                            {item.title}
                          </Link>
                          <div className="kz-card-meta">
                            <span>{item.year || item.status}</span>
                            {item.personalRating ? <span>★ {item.personalRating}</span> : null}
                          </div>
                          {isOwner && (
                            <button
                              type="button"
                              className="kz-btn kz-btn-danger"
                              style={{ padding: '5px 8px', fontSize: '0.75rem', marginTop: '4px' }}
                              onClick={() => removeItem(item.mediaType, item.mediaId)}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'collections' && (
              <section className="kzp-panel">
                <h2 style={{ margin: '0 0 10px', fontFamily: 'Outfit, sans-serif', fontSize: '1.2rem' }}>Collections</h2>
                <p style={{ margin: 0, color: 'var(--p-muted)' }}>
                  No custom collections created yet. Use your Watchlist to organize your saved titles.
                </p>
              </section>
            )}

            {activeTab === 'activity' && (
              <section className="kzp-panel">
                <h2 style={{ margin: '0 0 14px', fontFamily: 'Outfit, sans-serif', fontSize: '1.2rem' }}>Activity</h2>
                {activityItems.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--p-muted)' }}>No recent activity recorded yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {activityItems.map((act) => (
                      <Link key={act.id} to={act.to} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', borderRadius: '8px', background: 'var(--p-card)', border: '1px solid var(--p-border)' }}>
                        <span style={{ fontSize: '0.88rem' }}>{act.text}</span>
                        <span style={{ fontSize: '0.76rem', color: 'var(--p-muted)', flexShrink: 0 }}>
                          {new Date(act.date).toLocaleDateString()}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'about' && (
              <section className="kzp-panel" style={{ display: 'grid', gap: '14px' }}>
                <h2 style={{ margin: 0, fontFamily: 'Outfit, sans-serif', fontSize: '1.2rem' }}>About {profile.username}</h2>
                <p style={{ margin: 0, color: 'var(--p-muted)' }}>{profile.bio || 'No bio added yet.'}</p>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.82rem', marginBottom: '8px' }}>Favourite Genres</strong>
                  {profile.favoriteGenres?.length ? (
                    <div className="kzp-genre-grid">
                      {profile.favoriteGenres.map((g) => (
                        <span key={g} className="kzp-genre-chip active" style={{ cursor: 'default' }}>
                          {g}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.85rem', color: 'var(--p-muted)' }}>None selected yet.</span>
                  )}
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--p-muted)' }}>
                  Preferred Language: <strong style={{ color: 'var(--p-text)' }}>{profile.preferredLanguage || 'English'}</strong>
                  {joinDateLabel ? ` • Joined ${joinDateLabel}` : ''}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: About Me & Recent Activity */}
          <aside style={{ display: 'grid', gap: '18px' }}>
            <section className="kzp-panel" style={{ display: 'grid', gap: '12px' }}>
              <h3 style={{ margin: 0, fontFamily: 'Outfit, sans-serif', fontSize: '1.08rem' }}>About Me</h3>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--p-muted)', lineHeight: 1.55 }}>
                {profile.bio || 'No bio added yet.'}
              </p>

              {profile.favoriteGenres?.length > 0 && (
                <div>
                  <span style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '8px' }}>
                    Favourite Genres
                  </span>
                  <div className="kzp-genre-grid">
                    {profile.favoriteGenres.map((g) => (
                      <span key={g} className="kzp-genre-chip" style={{ padding: '4px 10px', fontSize: '0.74rem', cursor: 'default' }}>
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ fontSize: '0.8rem', color: 'var(--p-muted)' }}>
                Language: <strong style={{ color: 'var(--p-text)' }}>{profile.preferredLanguage || 'English'}</strong>
                {joinDateLabel && <span> • Joined {joinDateLabel}</span>}
              </div>
            </section>

            <section className="kzp-panel" style={{ display: 'grid', gap: '10px' }}>
              <h3 style={{ margin: 0, fontFamily: 'Outfit, sans-serif', fontSize: '1.08rem' }}>Recent Activity</h3>
              {activityItems.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--p-muted)' }}>No recent activity yet.</p>
              ) : (
                activityItems.slice(0, 4).map((act) => (
                  <Link key={act.id} to={act.to} style={{ fontSize: '0.82rem', color: 'var(--p-muted)', display: 'block' }}>
                    <span style={{ color: 'var(--p-crimson-hi)', marginRight: '6px' }}>•</span>
                    {act.text}
                  </Link>
                ))
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Profile;

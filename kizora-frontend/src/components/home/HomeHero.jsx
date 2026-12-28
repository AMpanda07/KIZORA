import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useWatchlist } from '../../providers';

const HomeHero = ({ items = [] }) => {
  const { isAuthenticated } = useAuth();
  const { getItem, upsertItem, removeItem } = useWatchlist();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);

  const safeItems = items.filter(Boolean);
  const activeIndex = index < safeItems.length ? index : 0;
  const item = safeItems[activeIndex];

  useEffect(() => {
    if (safeItems.length <= 1 || paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % safeItems.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [safeItems.length, paused]);

  if (!item) return null;

  const mediaType = item.mediaType === 'movie' ? 'movie' : 'anime';
  const saved = Boolean(getItem(mediaType, item.id));
  const genresText = Array.isArray(item.genres)
    ? item.genres
        .slice(0, 3)
        .map((g) => (typeof g === 'string' ? g : g?.name))
        .filter(Boolean)
        .join(', ')
    : '';

  const handleToggleWatchlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setBusy(true);
    try {
      if (saved) {
        await removeItem(mediaType, item.id);
      } else {
        await upsertItem({
          mediaId: String(item.id),
          mediaType,
          title: item.title,
          poster: item.poster || item.coverImage || '',
          year: item.year ? String(item.year) : '',
          status: 'Planning',
          totalEpisodes: item.episodes || null,
        });
      }
    } catch {
      /* ignore transient errors */
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="kzh-hero"
      aria-label="Featured spotlight"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {(item.banner || item.poster || item.coverImage) && (
        <img
          className="kzh-hero-bg"
          src={item.banner || item.poster || item.coverImage}
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
      <div className="kzh-hero-scrim" />

      <div className="kzh-hero-content">
        <span className="kzh-hero-pill">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M13.5 2s.5 3.5-2 6c-2.5 2.5-3.5 4.5-3.5 7a6 6 0 0 0 12 0c0-3.5-2-6.5-4.5-8.5 0 0-.5 2-2 3.5 0 0 1-4 0-8z" />
          </svg>
          Trending Now
        </span>

        <h1 className="kz-hero-title" style={{ marginBottom: '8px' }}>
          {item.title}
        </h1>

        <div className="kzh-hero-meta">
          {item.externalScore ? (
            <span className="kzh-hero-rating">
              ★ {item.externalScore}
              <span style={{ color: 'var(--kz-text-muted)', fontWeight: 500 }}>/10</span>
            </span>
          ) : null}
          {item.year ? <span>• {item.year}</span> : null}
          {genresText ? <span>• {genresText}</span> : null}
        </div>

        <p className="kz-hero-desc">
          {item.synopsis || 'Explore community ratings, reviews, and full metadata on KIZORA.'}
        </p>

        <div className="kzh-hero-actions">
          <Link to={`/${mediaType}/${item.id}`} className="kz-btn kz-btn-primary">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            View Details
          </Link>
          <button
            type="button"
            className="kz-btn"
            disabled={busy}
            onClick={handleToggleWatchlist}
            style={{
              background: saved ? 'var(--kz-accent-soft)' : 'rgba(23, 25, 37, 0.85)',
              borderColor: saved ? 'var(--kz-border-strong)' : 'var(--kz-border)',
            }}
          >
            {saved ? '✓ In Watchlist' : '★ Add to List'}
          </button>
        </div>
      </div>

      {safeItems.length > 1 && (
        <div className="kzh-hero-dots" role="tablist" aria-label="Featured items">
          {safeItems.map((entry, idx) => (
            <button
              key={`${entry.mediaType}-${entry.id}`}
              type="button"
              className={`kzh-hero-dot ${idx === activeIndex ? 'active' : ''}`}
              aria-label={`Show featured item ${idx + 1}: ${entry.title}`}
              aria-selected={idx === activeIndex}
              onClick={() => setIndex(idx)}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default HomeHero;

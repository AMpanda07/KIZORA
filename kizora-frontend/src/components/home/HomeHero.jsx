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
  const [touchStartX, setTouchStartX] = useState(null);

  const safeItems = items.filter(Boolean);
  const activeIndex = index < safeItems.length ? index : 0;
  const item = safeItems[activeIndex];

  useEffect(() => {
    if (safeItems.length <= 1 || paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % safeItems.length);
    }, 5000);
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
        .join(' / ')
    : '';

  const handleToggleWatchlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (busy) return;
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
      className="kzh-hero-wrap"
      aria-label="Featured spotlight"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        if (touchStartX === null || safeItems.length <= 1) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX;
        const delta = endX - touchStartX;
        if (Math.abs(delta) > 40) {
          setIndex((prev) =>
            delta < 0 ? (prev + 1) % safeItems.length : (prev - 1 + safeItems.length) % safeItems.length
          );
        }
        setTouchStartX(null);
      }}
    >
      <article className="kzh-hero-card">
        {(item.poster || item.banner || item.coverImage) && (
          <img
            key={`bg-${mediaType}-${item.id}`}
            className="kzh-hero-bg kzh-hero-fade"
            src={item.poster || item.banner || item.coverImage}
            alt={item.title}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div className="kzh-hero-scrim" />

        <div key={`content-${mediaType}-${item.id}`} className="kzh-hero-content kzh-hero-fade">
          <span className="kzh-neo-tag">
            {mediaType === 'movie' ? 'FEATURED MOVIE' : 'FEATURED ANIME'}
          </span>

          <h1 className="kzh-hero-title">{item.title}</h1>

          <div className="kzh-hero-meta">
            {item.externalScore ? (
              <span style={{ color: 'var(--kz-amber)', fontWeight: 800 }}>★ {item.externalScore}/10</span>
            ) : null}
            {item.year ? <span>{item.year}</span> : null}
            {genresText ? <span>{genresText}</span> : null}
          </div>

          <p className="kz-hero-desc" style={{ marginBottom: '18px', maxWidth: '560px' }}>
            {item.synopsis || 'Explore ratings, community reviews, and full details on KIZORA.'}
          </p>

          <div className="kzh-hero-actions">
            <Link to={`/${mediaType}/${item.id}`} className="kzh-neo-btn kzh-neo-btn-primary">
              ▶ VIEW DETAILS
            </Link>
            <button
              type="button"
              className={`kzh-neo-btn ${saved ? 'kzh-neo-btn-saved' : ''}`}
              disabled={busy}
              onClick={handleToggleWatchlist}
            >
              {saved ? '✓ IN LIST' : '+ ADD TO LIST'}
            </button>
          </div>
        </div>

        {safeItems.length > 1 && (
          <div className="kzh-hero-dots" role="tablist" aria-label="Featured slides">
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
      </article>
    </section>
  );
};

export default HomeHero;

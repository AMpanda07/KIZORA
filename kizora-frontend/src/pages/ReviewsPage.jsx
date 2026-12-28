import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const ReviewsPage = () => {
  const { id } = useParams();
  const [reviews, setReviews] = useState([]);
  const [singleReview, setSingleReview] = useState(null);
  const [mediaType, setMediaType] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    if (id) {
      apiFetch(`/api/reviews/${encodeURIComponent(id)}`, { signal: controller.signal })
        .then((d) => setSingleReview(d.review || null))
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message || 'Review not found.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    } else {
      const qs = new URLSearchParams({ sort });
      if (mediaType) qs.set('mediaType', mediaType);
      apiFetch(`/api/reviews?${qs.toString()}`, { signal: controller.signal })
        .then((d) => setReviews(d.reviews || []))
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message || 'Failed to load reviews.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }

    return () => controller.abort();
  }, [id, mediaType, sort]);

  if (id) {
    return (
      <div className="kz-container kz-main">
        <Link to="/reviews" className="kz-btn" style={{ marginBottom: '18px' }}>
          ← All Reviews
        </Link>
        {loading ? (
          <div className="kz-panel">Loading review...</div>
        ) : error || !singleReview ? (
          <div className="kz-alert kz-alert-error">{error || 'Review not found.'}</div>
        ) : (
          <article className="kz-panel" style={{ display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <span className="kz-badge">{singleReview.mediaType}</span>
              <span className="kz-badge">★ {singleReview.rating}/10</span>
            </div>
            <h1 style={{ margin: 0, fontFamily: 'Outfit, sans-serif' }}>
              <Link to={`/${singleReview.mediaType}/${singleReview.mediaId}`}>
                {singleReview.mediaTitle}
              </Link>
            </h1>
            {singleReview.headline && <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{singleReview.headline}</h2>}
            <p style={{ margin: 0, color: 'var(--kz-text-muted)', whiteSpace: 'pre-line' }}>
              {singleReview.content || 'No written commentary.'}
            </p>
            <div style={{ fontSize: '0.84rem', color: 'var(--kz-text-dim)' }}>
              Reviewed by <strong>{singleReview.authorName}</strong> on{' '}
              {new Date(singleReview.createdAt).toLocaleDateString()} • Likes: {singleReview.likesCount || 0} • Helpful:{' '}
              {singleReview.helpfulCount || 0}
            </div>
          </article>
        )}
      </div>
    );
  }

  return (
    <div className="kz-container kz-main">
      <div className="kz-section-head">
        <h1 className="kz-section-title" style={{ fontSize: '1.85rem' }}>Community Reviews</h1>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <select className="kz-select" style={{ width: 'auto' }} value={mediaType} onChange={(e) => setMediaType(e.target.value)}>
            <option value="">All Media</option>
            <option value="anime">Anime Only</option>
            <option value="movie">Movies Only</option>
          </select>
          <select className="kz-select" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest</option>
            <option value="helpful">Most Helpful</option>
            <option value="likes">Most Liked</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
        </div>
      </div>

      {error && <div className="kz-alert kz-alert-error">{error}</div>}
      {loading ? (
        <div className="kz-panel">Loading community reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
          No reviews yet. Visit any anime or movie detail page to publish one.
        </div>
      ) : (
        <div className="kz-grid-wide">
          {reviews.map((rev) => {
            const hide = rev.containsSpoilers && !revealed[rev._id];
            return (
              <article key={rev._id} className="kz-panel" style={{ display: 'grid', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span className="kz-badge">{rev.mediaType}</span>
                    {rev.source && rev.source !== 'KIZORA' && (
                      <span className="kz-badge">{rev.source}</span>
                    )}
                  </div>
                  <span className="kz-badge">★ {rev.rating}/10</span>
                </div>
                <Link to={`/${rev.mediaType}/${rev.mediaId}`} style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                  {rev.mediaTitle}
                </Link>
                {rev.headline && <strong style={{ fontSize: '0.92rem' }}>{rev.headline}</strong>}
                {hide ? (
                  <button
                    type="button"
                    className="kz-btn"
                    onClick={() => setRevealed((p) => ({ ...p, [rev._id]: true }))}
                  >
                    Reveal Spoiler Review
                  </button>
                ) : (
                  rev.content && (
                    <p style={{ margin: 0, color: 'var(--kz-text-muted)', fontSize: '0.88rem' }}>
                      {rev.content.slice(0, 220)}
                      {rev.content.length > 220 ? '...' : ''}
                    </p>
                  )
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--kz-text-dim)' }}>
                  <span>by {rev.authorName}</span>
                  <Link to={`/reviews/${rev._id}`} className="kz-link-more">
                    Read More →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReviewsPage;

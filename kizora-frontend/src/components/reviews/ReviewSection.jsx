import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../utils/api';
import { useAuth } from '../../providers';

const RATING_OPTIONS = Array.from({ length: 20 }, (_, i) => (i + 1) * 0.5);

const ReviewSection = ({ mediaType, mediaId, mediaTitle, mediaPoster, onReviewsLoaded }) => {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [communityRating, setCommunityRating] = useState({ averageRating: null, totalRatings: 0 });
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revealedSpoilers, setRevealedSpoilers] = useState({});

  // Form state
  const [editingId, setEditingId] = useState(null);
  const [rating, setRating] = useState(8);
  const [headline, setHeadline] = useState('');
  const [content, setContent] = useState('');
  const [containsSpoilers, setContainsSpoilers] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(
        `/api/reviews/media/${mediaType}/${encodeURIComponent(mediaId)}?sort=${sort}`
      );
      const list = Array.isArray(data.reviews) ? data.reviews : [];
      setReviews(list);
      setCommunityRating(data.communityRating || { averageRating: null, totalRatings: 0 });
      if (typeof onReviewsLoaded === 'function') {
        onReviewsLoaded(list, data.communityRating || null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  }, [mediaType, mediaId, sort]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const myReview = user ? reviews.find((r) => String(r.user) === String(user.id)) : null;

  const startEdit = (rev) => {
    setEditingId(rev._id);
    setRating(rev.rating);
    setHeadline(rev.headline || '');
    setContent(rev.content || '');
    setContainsSpoilers(Boolean(rev.containsSpoilers));
    setFeedback('');
  };

  const resetForm = () => {
    setEditingId(null);
    setRating(8);
    setHeadline('');
    setContent('');
    setContainsSpoilers(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');
    try {
      if (editingId) {
        await apiFetch(`/api/reviews/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ rating: Number(rating), headline, content, containsSpoilers }),
        });
        setFeedback('Review updated.');
      } else {
        await apiFetch('/api/reviews', {
          method: 'POST',
          body: JSON.stringify({
            mediaId: String(mediaId),
            mediaType,
            mediaTitle,
            mediaPoster,
            rating: Number(rating),
            headline,
            content,
            containsSpoilers,
          }),
        });
        setFeedback('Review published.');
      }
      resetForm();
      await loadReviews();
    } catch (err) {
      setFeedback(err.message || 'Failed to save review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/api/reviews/${id}`, { method: 'DELETE' });
      if (editingId === id) resetForm();
      await loadReviews();
    } catch (err) {
      setFeedback(err.message || 'Failed to delete review.');
    }
  };

  const handleVote = async (id, voteType) => {
    if (!isAuthenticated) {
      setFeedback('Sign in to vote on reviews.');
      return;
    }
    try {
      await apiFetch(`/api/reviews/${id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ voteType }),
      });
      await loadReviews();
    } catch (err) {
      setFeedback(err.message || 'Could not record vote.');
    }
  };

  return (
    <section className="kz-section" aria-label="Community reviews">
      <div className="kz-section-head">
        <div>
          <h2 className="kz-section-title">KIZORA Community Reviews</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--kz-text-muted)', fontSize: '0.88rem' }}>
            {communityRating.totalRatings > 0
              ? `KIZORA Rating: ${communityRating.averageRating}/10 across ${communityRating.totalRatings} ${communityRating.totalRatings === 1 ? 'review' : 'reviews'}`
              : 'No KIZORA community ratings yet — be the first to review.'}
          </p>
        </div>

        <select
          className="kz-select"
          style={{ width: 'auto', minWidth: '160px' }}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort reviews"
        >
          <option value="newest">Newest First</option>
          <option value="helpful">Most Helpful</option>
          <option value="likes">Most Liked</option>
          <option value="highest">Highest Rated</option>
          <option value="lowest">Lowest Rated</option>
        </select>
      </div>

      {feedback && <div className="kz-alert">{feedback}</div>}
      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {/* Review Composer */}
      <div className="kz-panel" style={{ marginBottom: '24px' }}>
        {!isAuthenticated ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <span>Sign in to rate this title (0.5–10) and publish your review.</span>
            <Link to="/login" className="kz-btn kz-btn-primary">
              Sign In to Review
            </Link>
          </div>
        ) : myReview && !editingId ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <span>
              You rated this <strong>{myReview.rating}/10</strong>.
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="kz-btn" onClick={() => startEdit(myReview)}>
                Edit Your Review
              </button>
              <button type="button" className="kz-btn kz-btn-danger" onClick={() => handleDelete(myReview._id)}>
                Delete
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>
              {editingId ? 'Edit Your Review' : `Review ${mediaTitle}`}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--kz-text-muted)', marginBottom: '4px' }}>
                  Rating (0.5–10)
                </label>
                <select
                  className="kz-select"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  {RATING_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r} / 10
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--kz-text-muted)', marginBottom: '4px' }}>
                  Headline
                </label>
                <input
                  type="text"
                  className="kz-input"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Sum up your thoughts..."
                  maxLength={140}
                />
              </div>
            </div>

            <textarea
              className="kz-textarea"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your review (optional)..."
              maxLength={4000}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={containsSpoilers}
                  onChange={(e) => setContainsSpoilers(e.target.checked)}
                />
                Contains spoilers
              </label>

              <div style={{ display: 'flex', gap: '8px' }}>
                {editingId && (
                  <button type="button" className="kz-btn" onClick={resetForm}>
                    Cancel
                  </button>
                )}
                <button type="submit" className="kz-btn kz-btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingId ? 'Update Review' : 'Publish Review'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="kz-panel">Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
          No reviews yet for this title.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '14px' }}>
          {reviews.map((rev) => {
            const isOwner = user && String(rev.user) === String(user.id);
            const spoilerHidden = rev.containsSpoilers && !revealedSpoilers[rev._id];
            return (
              <article key={rev._id} className="kz-panel" style={{ display: 'grid', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <strong>{rev.authorName}</strong>{' '}
                    <span style={{ color: 'var(--kz-text-dim)', fontSize: '0.8rem' }}>
                      • {new Date(rev.createdAt).toLocaleDateString()} {rev.edited ? '(edited)' : ''}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {rev.source && rev.source !== 'KIZORA' && (
                      <span className="kz-badge">{rev.source}</span>
                    )}
                    {rev.containsSpoilers && (
                      <span className="kz-badge" style={{ color: 'var(--kz-rose)' }}>
                        Spoiler
                      </span>
                    )}
                    <span className="kz-badge">★ {rev.rating}/10</span>
                  </div>
                </div>

                {rev.headline && <h4 style={{ margin: 0, fontSize: '1rem' }}>{rev.headline}</h4>}

                {spoilerHidden ? (
                  <div>
                    <p style={{ margin: '0 0 8px', color: 'var(--kz-text-muted)', fontSize: '0.88rem' }}>
                      This review contains spoilers.
                    </p>
                    <button
                      type="button"
                      className="kz-btn"
                      onClick={() => setRevealedSpoilers((p) => ({ ...p, [rev._id]: true }))}
                    >
                      Reveal Spoiler
                    </button>
                  </div>
                ) : (
                  rev.content && (
                    <p style={{ margin: 0, color: 'var(--kz-text-muted)', whiteSpace: 'pre-line' }}>
                      {rev.content}
                    </p>
                  )
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingTop: '6px' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {!rev.isExternal ? (
                      <>
                        <button
                          type="button"
                          className={`kz-btn ${rev.userVotes?.liked ? 'kz-btn-primary' : ''}`}
                          disabled={isOwner}
                          onClick={() => handleVote(rev._id, 'like')}
                        >
                          Like ({rev.likesCount || 0})
                        </button>
                        <button
                          type="button"
                          className={`kz-btn ${rev.userVotes?.helpful ? 'kz-btn-primary' : ''}`}
                          disabled={isOwner}
                          onClick={() => handleVote(rev._id, 'helpful')}
                        >
                          Helpful ({rev.helpfulCount || 0})
                        </button>
                      </>
                    ) : (
                      rev.externalUrl && (
                        <a
                          href={rev.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="kz-btn"
                        >
                          Read on {rev.source || 'Source'} ↗
                        </a>
                      )
                    )}
                    <Link to={`/reviews/${rev._id}`} className="kz-btn">
                      Permalink
                    </Link>
                  </div>

                  {isOwner && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="button" className="kz-btn" onClick={() => startEdit(rev)}>
                        Edit
                      </button>
                      <button type="button" className="kz-btn kz-btn-danger" onClick={() => handleDelete(rev._id)}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ReviewSection;

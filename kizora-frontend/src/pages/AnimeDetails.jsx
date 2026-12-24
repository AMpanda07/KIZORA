import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectAnimeById } from '../redux/slices/animeSlice';
import { useReviews } from '../hooks/useReviews';
import { showToast } from '../utils/toast';
import { Star, Heart, ThumbsUp, Users } from 'lucide-react';
import './AnimeDetails.css';

// Star rating component with half-star support
const StarRating = ({ value, readOnly = false, onChange }) => {
  const stars = [];
  const fullStars = Math.floor(value);

  // Generate star ratings from 0.5 to 10 in 0.5 increments
  // But display as 1-10 with half stars
  for (let i = 1; i <= 10; i += 0.5) {
    const isFull = i <= fullStars;
    const isHalf = !isFull && i === Math.round(value * 2) / 2;
    const isSelected = !readOnly && i === Math.round(value * 2) / 2;

    stars.push(
      <span
        key={i}
        className={`star ${isSelected || isFull ? 'filled' : ''} ${isHalf ? 'half' : ''}`}
        onClick={() => onChange && onChange(i)}
        title={isHalf ? `${i} stars (half)` : `${i} stars`}
      >
        {isHalf ? '⭒' : '★'} {/* half star vs full star */}
      </span>
    );
  }

  return <div className="star-rating">{stars}</div>;
};

const AnimeDetails = () => {
  const { animeId } = useParams();

  const _navigate = useNavigate();

  const _dispatch = useDispatch();

  // Load anime details from Redux
  const anime = useSelector(state => selectAnimeById(state, animeId));

  // Reviews hook
  const {
    reviews,
    loading,
    error,
    myReview,
    createReview,
    likeReview,
    deleteReview
  } = useReviews(animeId, 'anime');

  // Form state
  const [formTitle, setFormTitle] = useState(anime?.title || '');
  const [formRating, setFormRating] = useState(5);
  const [formReview, setFormReview] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [containsSpoilers, setContainsSpoilers] = useState(false);

  // Toast container reference (for future use)
  const _toastRef = useRef(null);

  useEffect(() => {
    // Fetch my review if user is authenticated
    const fetchMyReview = async () => {
      try {
        // In a real app, would check auth and fetch user's review
        // For now, we just check if any review exists for this anime by current user
        if (myReview) return;
        // The hook fetches all reviews, we look for one matching current user context
      } catch (_err) {
        console.error('Error fetching my review:', _err);
      }
    };
    fetchMyReview();
  }, [animeId, myReview]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formTitle || formRating < 0.5 || formRating > 10) {
      showToast('Please fill in all fields correctly', 'error');
      return;
    }

    try {
      await createReview({
        mediaId: animeId,
        title: formTitle,
        rating: formRating,
        review: formReview,
        author: 'currentUser', // Would come from auth context
        mediaType: 'anime',
        containsSpoilers: containsSpoilers
      });

      setShowForm(false);
      setFormRating(5);
      setFormReview('');
      setContainsSpoilers(false);
      fetchReviews(); // Refresh
      showToast('Review created successfully!', 'success');
    } catch (err) {
      showToast('Failed to create review', 'error');
      // err variable intentionally used for error handling display
    }
  };

  const _handleLike = async (reviewId) => {
    if (!myReview) { // Simplified: would check auth in real app
      showToast('Please log in to like reviews', 'info');
      return;
    }
    await likeReview(reviewId, 'currentUserId');
    showToast('Review liked!', 'success');
  };

  const handleDelete = async (reviewId) => {
    if (window.confirm('Are you sure you want to delete this review?')) {
      await deleteReview(reviewId);
      showToast('Review deleted', 'success');
    }
  };

  if (!anime) {
    return <div className="anime-detail-loading">Loading anime details...</div>;
  }

  return (
    <div className="anime-detail-page">
      <div className="page-header">
        <h1>{anime.title}</h1>
        <small>{anime.releaseYear || '2024'}</small>
      </div>

      <div className="anime-detail-grid">
        {/* Left: Poster & Info */}
        <div className="anime-detail-left">
          <img
            src={anime.coverImage || '/placeholder-anime.jpg'}
            alt={anime.title}
            className="anime-poster"
          />
          <div className="anime-meta">
            <p>{anime.genres?.join(', ') || 'Unknown genre'}</p>
            <p>Episodes: {anime.totalEpisodes || 'Unknown'}</p>
            <p>Status: {anime.status || 'Unknown'}</p>
          </div>
        </div>

        {/* Right: Synopsis & Stats */}
        <div className="anime-detail-right">
          <p className="synopsis">{anime.synopsis || 'No synopsis available.'}</p>

          <div className="detail-stats">
            <div className="stat-box">
              <Star rating={anime.score || 0} readOnly />
              <span>{anime.score ? `${anime.score}/10` : 'No rating yet'}</span>
            </div>
            <div className="stat-box">
              <Users className="icon-sm" /> <span>{reviews.length} Reviews</span>
            </div>
            <div className="stat-box">
              <Heart className="icon-sm" /> <span>{anime.viewCount || 0} Views</span>
            </div>
          </div>
        </div>
      </div>

      {/* Review Form */}
      {showForm && (
        <div className="review-form-overlay">
          <div className="review-form-card">
            <h3>{editingReviewId ? 'Edit Review' : 'Write a Review'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Rating</label>
                <StarRating
                  value={formRating}
                  readOnly={editingReviewId}
                  onChange={setFormRating}
                />
              </div>

              <div className="form-group">
                <label>Review</label>
                <textarea
                  value={formReview}
                  onChange={e => setFormReview(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  placeholder="Share your thoughts... (max 2000 chars)"
                ></textarea>
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={containsSpoilers}
                    onChange={e => setContainsSpoilers(e.target.checked)}
                  />
                  Contains spoilers
                </label>
              </div>

              <button type="submit" className="btn-primary">
                {editingReviewId ? 'Update Review' : 'Submit Review'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Existing Reviews List */}
      <div className="reviews-section">
        <h2>Reviews {reviews.length}</h2>

        {loading ? (
          <p>Loading reviews...</p>
        ) : error ? (
          <p className="error">Error loading reviews: {error}</p>
        ) : reviews.length === 0 ? (
          <p className="no-reviews">Be the first to review this anime!</p>
        ) : (
          <div className="reviews-list">
            {reviews.map(review => (
              <div
                key={review._id}
                className="review-card"
                style={{ borderLeftColor: review.containsSpoilers ? '#e53e3e' : 'transparent' }}
              >
                <div className="review-header">
                  <span className="review-author">{review.author}</span>
                  <span className="review-date">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                  {review.containsSpoilers && (
                    <span className="spoiler-tag">⚠️ Spoilers</span>
                  )}
                  <button
                    className="review-action-btn like-btn"
                    onClick={() => likeReview(review._id)}
                  >
                    <ThumbsUp className="icon-sm" />
                    <span>{review.likes}</span>
                  </button>
                </div>

                <p className="review-text">{review.review || 'No text'}</p>

                {review._id === myReview?._id && (
                  <div className="review-actions-small">
                    <button
                      className="btn-edit small-btn"
                      onClick={() => setEditingReviewId(review._id)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn-delete small-btn"
                      onClick={() => handleDelete(review._id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Write Review CTA */}
      <div className="cta-section">
        <button className="cta-btn" onClick={() => setShowForm(true)}>
          Write Your Review
        </button>
      </div>
    </div>
  );
};

export default AnimeDetails;
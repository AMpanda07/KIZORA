import React from 'react';
import { Link } from 'react-router-dom';
import PosterImage from '../common/PosterImage';

const ReviewCard = ({ review }) => {
  if (!review) return null;
  const mediaType = review.mediaType === 'movie' ? 'movie' : 'anime';
  const detailLink = `/reviews/${encodeURIComponent(review._id)}`;
  const initial = (review.authorName || 'K').slice(0, 1).toUpperCase();
  const formattedDate = review.createdAt ? new Date(review.createdAt).toLocaleDateString() : '';

  return (
    <article className="kzh-review-card">
      <div className="kzh-review-top">
        <div className="kzh-review-author">
          <div className="kzh-avatar" aria-hidden="true">
            {review.authorAvatar ? (
              <img
                src={review.authorAvatar}
                alt=""
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              initial
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <strong style={{ display: 'block', fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {review.authorName || 'Reviewer'}
            </strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--kz-text-muted)' }}>
              {formattedDate}
              {review.source && review.source !== 'KIZORA' ? ` • ${review.source}` : ''}
            </span>
          </div>
        </div>
        <span style={{ color: 'var(--kz-accent-strong)', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0 }}>
          ★ {review.rating}
          <span style={{ color: 'var(--kz-text-muted)', fontWeight: 500, fontSize: '0.78rem' }}>/10</span>
        </span>
      </div>

      <div className="kzh-review-body">
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link
            to={`/${mediaType}/${review.mediaId}`}
            style={{ fontSize: '0.8rem', color: 'var(--kz-accent-strong)', fontWeight: 600 }}
          >
            {review.mediaTitle}
          </Link>
          {review.headline && (
            <h3 style={{ margin: '3px 0 0', fontSize: '0.95rem', lineHeight: 1.3 }}>
              {review.headline}
            </h3>
          )}
          <p className="kzh-review-snippet">
            {review.containsSpoilers
              ? 'Contains spoilers — open review to reveal.'
              : review.content || 'Read full community commentary.'}
          </p>
        </div>

        {review.mediaPoster && (
          <Link to={`/${mediaType}/${review.mediaId}`} className="kzh-review-thumb" aria-label={review.mediaTitle}>
            <PosterImage src={review.mediaPoster} alt={review.mediaTitle} title={review.mediaTitle} />
          </Link>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--kz-text-muted)', paddingTop: '4px', borderTop: '1px solid var(--kz-border)' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <span>👍 {review.likesCount || 0}</span>
          <span>Helpful: {review.helpfulCount || 0}</span>
        </div>
        <Link to={detailLink} style={{ color: 'var(--kz-accent-strong)', fontWeight: 600 }}>
          Read More &rsaquo;
        </Link>
      </div>
    </article>
  );
};

export default ReviewCard;

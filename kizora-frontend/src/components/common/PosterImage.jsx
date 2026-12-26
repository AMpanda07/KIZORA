import React, { useState, useEffect } from 'react';

const PosterImage = ({
  src,
  fallbackSrc,
  alt = '',
  title = '',
  className = '',
  style = {},
  loading = 'lazy',
}) => {
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc || '');
  const [failed, setFailed] = useState(!(src || fallbackSrc));

  useEffect(() => {
    const next = src || fallbackSrc || '';
    setCurrentSrc(next);
    setFailed(!next);
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      return;
    }
    setFailed(true);
  };

  if (failed || !currentSrc) {
    return (
      <div
        className={className}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px',
          textAlign: 'center',
          background: 'linear-gradient(145deg, var(--kz-surface) 0%, var(--kz-bg-elevated) 100%)',
          color: 'var(--kz-text-muted)',
          fontSize: '0.78rem',
          fontWeight: 600,
          ...style,
        }}
        aria-label={alt || title || 'Poster unavailable'}
      >
        <span
          style={{
            fontFamily: 'Outfit, sans-serif',
            fontSize: '1.35rem',
            color: 'var(--kz-accent)',
            marginBottom: '4px',
          }}
        >
          {(title || alt || 'K').slice(0, 1).toUpperCase()}
        </span>
        <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {title || alt || 'No Artwork'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt || title}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        ...style,
      }}
    />
  );
};

export default PosterImage;

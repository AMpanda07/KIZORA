/**
 * Default avatar images for fallback display
 */
export const defaultAvatar = 'https://api.dicebear.com/7.x/initials/svg?seed=Anonymous';

/**
 * Get avatar URL for a user
 * @param {string} src - Avatar URL from provider
 * @param {string} seed - Seed for dicebear if no src
 * @returns {string} Avatar URL
 */
export function avatarUrl(src, seed = 'Anonymous') {
  if (src && typeof src === 'string' && src.trim()) {
    return src;
  }

  // Use DiceBear initials avatar as fallback
  const encodedSeed = encodeURIComponent(seed);
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodedSeed}`;
}

/**
 * Avatar component for displaying user avatars with fallback
 */
export function Avatar({ src, name = 'User', size = 32, className = '', ...props }) {
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [src]);

  const handleError = () => {
    setImgError(true);
  };

  const avatarSrc = !imgError && src ? src : avatarUrl(null, name);

  return React.createElement('img', {
    src: avatarSrc,
    alt: name || 'Avatar',
    className: 'rounded-full object-cover ' + className,
    width: size,
    height: size,
    onError: handleError,
    ...props,
  });
}
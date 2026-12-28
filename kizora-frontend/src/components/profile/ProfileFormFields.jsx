import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../../utils/api';

export const GENRE_OPTIONS = [
  'Action',
  'Adventure',
  'Fantasy',
  'Sci-Fi',
  'Drama',
  'Comedy',
  'Thriller',
  'Horror',
  'Romance',
  'Mystery',
  'Animation',
  'Documentary',
];

export const LANGUAGE_OPTIONS = ['English', 'Japanese', 'Hindi', 'Korean', 'Spanish', 'French', 'Other'];

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,32}$/;

const ProfileFormFields = ({
  userId,
  initialValues,
  submitLabel,
  submitting,
  error,
  onSubmit,
}) => {
  const fileInputRef = useRef(null);
  const [avatar, setAvatar] = useState(initialValues?.avatar || '');
  const [avatarError, setAvatarError] = useState('');
  const [username, setUsername] = useState(initialValues?.username || '');
  const [usernameStatus, setUsernameStatus] = useState({ checked: false, available: true, message: '' });
  const [bio, setBio] = useState((initialValues?.bio || '').slice(0, 150));
  const [favoriteGenres, setFavoriteGenres] = useState(initialValues?.favoriteGenres || []);
  const [preferredLanguage, setPreferredLanguage] = useState(initialValues?.preferredLanguage || 'English');
  const [themePref, setThemePref] = useState(initialValues?.theme || 'dark');

  useEffect(() => {
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus({ checked: false, available: false, message: 'Username is required.' });
      return undefined;
    }
    if (!USERNAME_REGEX.test(trimmed)) {
      setUsernameStatus({
        checked: false,
        available: false,
        message: 'Use 3–32 characters: letters, numbers, _, ., or -.',
      });
      return undefined;
    }
    if (initialValues?.username && trimmed.toLowerCase() === initialValues.username.toLowerCase()) {
      setUsernameStatus({ checked: true, available: true, message: '' });
      return undefined;
    }

    const timer = setTimeout(() => {
      const qs = new URLSearchParams({ username: trimmed });
      if (userId) qs.set('excludeUserId', String(userId));
      apiFetch(`/api/auth/check-username?${qs.toString()}`)
        .then((res) => {
          setUsernameStatus({
            checked: true,
            available: Boolean(res.available),
            message: res.available ? 'Username is available.' : res.message || 'Username is already taken.',
          });
        })
        .catch(() => {
          setUsernameStatus({ checked: false, available: true, message: '' });
        });
    }, 350);

    return () => clearTimeout(timer);
  }, [username, initialValues?.username, userId]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError('');

    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setAvatarError('Please select a JPG, JPEG, PNG, or WebP image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Image size must be 2 MB or smaller.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleGenre = (genre) => {
    setFavoriteGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const trimmedUser = username.trim();
    if (!USERNAME_REGEX.test(trimmedUser)) {
      setUsernameStatus({
        checked: false,
        available: false,
        message: 'Username must be 3–32 characters (letters, numbers, _, ., -).',
      });
      return;
    }
    if (usernameStatus.checked && !usernameStatus.available) return;

    onSubmit({
      username: trimmedUser,
      displayName: trimmedUser,
      avatar,
      bio: bio.trim().slice(0, 150),
      favoriteGenres,
      preferredLanguage,
      theme: themePref,
    });
  };

  return (
    <form onSubmit={handleFormSubmit}>
      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {/* Avatar Upload */}
      <div className="kzp-avatar-row">
        <div className="kzp-avatar-preview">
          {avatar ? (
            <img src={avatar} alt="Avatar preview" />
          ) : (
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--p-muted)" strokeWidth="1.8" aria-hidden="true">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          )}
          <span className="kzp-camera-badge" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </span>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleAvatarChange}
            style={{ display: 'none' }}
          />
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="kzp-upload-btn" onClick={() => fileInputRef.current?.click()}>
              {avatar ? 'Change Avatar' : 'Upload Avatar'}
            </button>
            {avatar && (
              <button
                type="button"
                className="kzp-genre-chip"
                onClick={() => {
                  setAvatar('');
                  setAvatarError('');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
              >
                Remove
              </button>
            )}
          </div>
          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--p-muted)', marginTop: '6px' }}>
            JPG, PNG, WebP • Max 2MB
          </span>
          {avatarError && (
            <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--p-crimson-hi)', marginTop: '4px' }}>
              {avatarError}
            </span>
          )}
        </div>
      </div>

      {/* Username */}
      <div className="kzp-field">
        <label className="kzp-label" htmlFor="kzp-username">
          Username <span style={{ color: 'var(--p-crimson-hi)' }}>*</span>
        </label>
        <input
          id="kzp-username"
          type="text"
          className="kzp-input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Your unique handle"
          minLength={3}
          maxLength={32}
          required
        />
        {usernameStatus.message && (
          <span
            style={{
              display: 'block',
              fontSize: '0.76rem',
              marginTop: '4px',
              color: usernameStatus.available ? 'var(--kz-emerald)' : 'var(--p-crimson-hi)',
            }}
          >
            {usernameStatus.message}
          </span>
        )}
      </div>

      {/* Bio */}
      <div className="kzp-field">
        <label className="kzp-label" htmlFor="kzp-bio">
          Bio <span style={{ color: 'var(--p-muted)', fontWeight: 400 }}>(Optional)</span>
        </label>
        <textarea
          id="kzp-bio"
          className="kzp-textarea"
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, 150))}
          placeholder="Tell us about your movie and anime interests..."
          maxLength={150}
        />
        <div style={{ textAlign: 'right', fontSize: '0.74rem', color: 'var(--p-muted)', marginTop: '4px' }}>
          {bio.length}/150
        </div>
      </div>

      {/* Favourite Genres */}
      <div className="kzp-field">
        <span className="kzp-label">Favourite Genres</span>
        <div className="kzp-genre-grid">
          {GENRE_OPTIONS.map((genre) => {
            const active = favoriteGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                className={`kzp-genre-chip ${active ? 'active' : ''}`}
                aria-pressed={active}
                onClick={() => toggleGenre(genre)}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preferred Language */}
      <div className="kzp-field">
        <label className="kzp-label" htmlFor="kzp-lang">
          Preferred Language
        </label>
        <select
          id="kzp-lang"
          className="kzp-select"
          value={preferredLanguage}
          onChange={(e) => setPreferredLanguage(e.target.value)}
        >
          {LANGUAGE_OPTIONS.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>

      {/* Theme Preference */}
      <div className="kzp-field">
        <span className="kzp-label">Theme Preference</span>
        <div className="kzp-theme-toggle">
          <button
            type="button"
            className={`kzp-theme-option ${themePref === 'dark' ? 'active' : ''}`}
            onClick={() => setThemePref('dark')}
          >
            Dark Mode
          </button>
          <button
            type="button"
            className={`kzp-theme-option ${themePref === 'light' ? 'active' : ''}`}
            onClick={() => setThemePref('light')}
          >
            Light Mode
          </button>
        </div>
      </div>

      <button type="submit" className="kzp-submit-btn" disabled={submitting}>
        {submitting ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
};

export default ProfileFormFields;

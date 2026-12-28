import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useTheme } from '../providers';
import ProfileFormFields from '../components/profile/ProfileFormFields';
import '../styles/profile.css';

const ProfileCreation = () => {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (values) => {
    setSubmitting(true);
    setError('');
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
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to save profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="kzp-page">
      <div className="kz-container kzp-create-wrap">
        {/* Left Promotional Artwork Pane */}
        <aside className="kzp-promo-pane" aria-label="Create your profile">
          <div className="kzp-promo-moon" aria-hidden="true" />
          <svg className="kzp-promo-torii" viewBox="0 0 140 120" fill="#090A10" aria-hidden="true">
            <rect x="14" y="18" width="112" height="10" rx="3" />
            <rect x="24" y="38" width="92" height="7" />
            <rect x="34" y="28" width="10" height="92" />
            <rect x="96" y="28" width="10" height="92" />
          </svg>
          <div className="kzp-promo-content">
            <h1 className="kzp-promo-kicker">CREATE YOUR</h1>
            <div className="kzp-promo-big">PROFILE</div>
            <p style={{ margin: 0, color: '#A699AD', maxWidth: '340px', fontSize: '0.95rem', lineHeight: 1.55 }}>
              Join the KIZORA community and share your love for movies and anime!
            </p>
          </div>
        </aside>

        {/* Right Form Card */}
        <section className="kzp-form-card">
          <div className="kzp-form-head">
            <h2 style={{ margin: '0 0 4px', fontFamily: 'Outfit, sans-serif', fontSize: '1.5rem' }}>
              Tell Us About You
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--p-muted)' }}>
              Set up your profile to get started.
            </p>
          </div>

          <ProfileFormFields
            userId={user?.id}
            initialValues={{
              username: user?.username || '',
              avatar: user?.avatar || '',
              bio: user?.bio || '',
              favoriteGenres: user?.favoriteGenres || [],
              preferredLanguage: user?.preferredLanguage || 'English',
              theme: user?.preferences?.theme || theme || 'dark',
            }}
            submitLabel="Create Profile →"
            submitting={submitting}
            error={error}
            onSubmit={handleSubmit}
          />
        </section>
      </div>
    </div>
  );
};

export default ProfileCreation;

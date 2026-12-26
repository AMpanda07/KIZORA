import React from 'react';
import { useSettings, useAuth } from '../providers';

const Profile = () => {
  const { textColor, background } = useSettings();
  const { user, login, logout } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: background, color: textColor }}>
      <nav style={{ padding: '20px', background: 'rgba(10, 10, 15, 0.8)', backdropFilter: 'blur(10px)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '18px' }}>Profile</h2>
        </div>
      </nav>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        {user ? (
          <div style={{ background: 'rgba(42, 42, 62, 0.5)', padding: '32px', borderRadius: '12px', marginBottom: '32px' }}>
            <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '16px' }}>Welcome, {user.name}</h3>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>Email: {user.email}</p>
            <button
              onClick={logout}
              style={{
                width: '100%',
                padding: '12px',
                background: '#ef1696',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#fff',
                cursor: 'pointer',
                marginTop: '16px',
              }}
            >
              Logout
            </button>
          </div>
        ) : (
          <div style={{ background: 'rgba(42, 42, 62, 0.5)', padding: '32px', borderRadius: '12px', marginBottom: '32px' }}>
            <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '16px' }}>Sign In / Sign Up</h3>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>Access your watchlist and preferences</p>
            <button
              onClick={() => login({ email: 'user@kizora.app' })}
              style={{
                width: '100%',
                padding: '12px',
                background: '#b5a8ff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#0a0a0f',
                cursor: 'pointer',
                marginTop: '8px',
              }}
            >
              Login
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default Profile;
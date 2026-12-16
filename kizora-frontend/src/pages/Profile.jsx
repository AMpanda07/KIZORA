import React from 'react';
import { User, Settings, Shield, LogOut, Star, Play, Pause, RotateCcw, Moon, Sun } from 'lucide-react';
import { useAuth } from '../providers/AuthProvider';
import { useTheme } from '../providers/ThemeProvider';
import { useSettings } from '../providers/SettingsProvider';
import { useToast } from '../components/common/Toaster';

export function Profile() {
  const { user, logout, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { settings, updateSetting } = useSettings();
  const toast = useToast();

  const [isEditing, setIsEditing] = React.useState(false);
  const [name, setName] = React.useState(user?.name || 'Anime Fan');
  const [email, setEmail] = React.useState(user?.email || 'fan@kizora.app');

  React.useEffect(() => {
    setName(user?.name || 'Anime Fan');
    setEmail(user?.email || 'fan@kizora.app');
  }, [user]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const trimmedName = name.trim() || 'Anime Fan';
    const trimmedEmail = email.trim() || 'fan@kizora.app';
    setName(trimmedName);
    setEmail(trimmedEmail);
    login({ ...user, name: trimmedName, email: trimmedEmail });
    setIsEditing(false);
    toast.success('Profile updated successfully!');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Profile Header */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-6">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[var(--color-primary-accent)]/25 to-[var(--color-global-card)]/50 ring-2 ring-[var(--color-primary-accent-tr)] flex items-center justify-center text-3xl font-bold text-[var(--color-primary-accent)] shadow-glow">
          {user?.name ? user.name[0].toUpperCase() : <User className="w-12 h-12" />}
        </div>

        <div className="flex-1 text-center md:text-left space-y-3">
          <h1 className="text-display-md text-[var(--color-global-text)]">{user?.name || 'Anime Fan'}</h1>
          <p className="text-[var(--color-global-text-muted)] text-sm flex items-center justify-center md:justify-start gap-2">
            <Shield className="w-4 h-4" />
            {user?.email || 'fan@kizora.app'}
          </p>
          <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-2">
            <span className="px-3 py-1 text-xs font-semibold rounded-full bg-[var(--color-primary-accent)]/15 text-[var(--color-primary-accent)] border border-[var(--color-primary-accent)]/30 backdrop-blur-md">
              <Star className="w-3 h-3 inline mr-1" />
              VIP Member
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
          >
            <Settings className="w-4 h-4" />
            Edit Profile
          </button>
          {user && (
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-[var(--color-danger)]/90 hover:text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 border border-transparent transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          )}
        </div>
      </div>

      {/* Profile Edit Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-[var(--z-index-modal-backdrop)] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl p-6 w-full max-w-md animate-scale-in">
            <h3 className="text-display-md text-[var(--color-global-text)] mb-4">Edit Profile</h3>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-sm text-[var(--color-global-text-muted)] mb-1">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--color-surface-subtle)] text-[var(--color-global-text)] border border-[var(--color-border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-accent-tr)] transition-all"
                  disabled={!isEditing}
                  placeholder="Enter your name"
                />
              </div>

              <div>
                <label className="block text-sm text-[var(--color-global-text-muted)] mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--color-surface-subtle)] text-[var(--color-global-text)] border border-[var(--color-border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-accent-tr)] transition-all"
                  disabled={!isEditing}
                  placeholder="Enter your email"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[var(--color-primary-accent)] text-white font-semibold hover:brightness-110 hover:-translate-y-0.5 transition-all active:scale-95 shadow-glow"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Account Details Card */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="text-display-sm text-[var(--color-global-text)] flex items-center gap-2 border-b border-[var(--color-border-subtle)] pb-3">
            <User className="w-5 h-5 text-[var(--color-primary-accent)]" />
            Account Details
          </h2>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-[var(--color-global-text-dim)] mb-1">Display Name</p>
              <p className="text-[var(--color-global-text)] font-medium">{name || 'Anime Fan'}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-global-text-dim)] mb-1">Email Address</p>
              <p className="text-[var(--color-global-text)] font-medium">{email || 'fan@kizora.app'}</p>
            </div>
          </div>
        </div>

        {/* Playback & Preferences Card */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="text-display-sm text-[var(--color-global-text)] flex items-center gap-2 border-b border-[var(--color-border-subtle)] pb-3">
            <Settings className="w-5 h-5 text-[var(--color-primary-accent)]" />
            Playback Preferences
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)]">
              <div>
                <p className="font-medium text-[var(--color-global-text)] flex items-center gap-2">
                  {settings.autoplay ? <Play className="w-4 h-4 text-[var(--color-primary-accent)]" /> : <Pause className="w-4 h-4 text-[var(--color-primary-accent)]" />}
                  Autoplay Episodes
                </p>
                <p className="text-xs text-[var(--color-global-text-dim)]">Automatically play the next episode</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoplay}
                onChange={(e) => updateSetting('autoplay', e.target.checked)}
                className="w-5 h-5 accent-[var(--color-primary-accent)] cursor-pointer"
                aria-label="Autoplay Episodes"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)]">
              <div>
                <p className="font-medium text-[var(--color-global-text)] flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[var(--color-primary-accent)]" />
                  Skip Intro
                </p>
                <p className="text-xs text-[var(--color-global-text-dim)]">Automatically skip anime openings</p>
              </div>
              <input
                type="checkbox"
                checked={settings.skipIntro}
                onChange={(e) => updateSetting('skipIntro', e.target.checked)}
                className="w-5 h-5 accent-[var(--color-primary-accent)] cursor-pointer"
                aria-label="Skip Intro"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)]">
              <div>
                <p className="font-medium text-[var(--color-global-text)] flex items-center gap-2">
                  {theme === 'dark' ? <Moon className="w-4 h-4 text-[var(--color-primary-accent)]" /> : <Sun className="w-4 h-4 text-[var(--color-primary-accent)]" />}
                  {theme === 'dark' ? 'Dark Theme' : 'Light Theme'}
                </p>
                <p className="text-xs text-[var(--color-global-text-dim)]">Switch between dark and light mode</p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="flex items-center gap-2 px-3 py-2 rounded-full glass-pill text-xs font-semibold text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import React from 'react';
import { User, Settings, Shield, LogOut, Bell, Heart, Moon, Sun, Monitor, Check, Star, Play, Pause, RotateCcw } from 'lucide-react';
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

  const handleSaveProfile = (e) => {
    e.preventDefault();
    login({ ...user, name, email });
    setIsEditing(false);
    toast.success('Profile updated successfully!');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Profile Header */}
      <div className="glass rounded-3xl border border-[var(--color-global-border-color)] p-6 md:p-8 flex flex-col md:flex-row items-center gap-6">
        <div className="w-24 h-24 rounded-full bg-purple-600/30 border-2 border-purple-400 flex items-center justify-center text-3xl font-bold text-purple-300">
          {user?.name ? user.name[0].toUpperCase() : <User className="w-12 h-12" />}
        </div>

        <div className="flex-1 text-center md:text-left space-y-3">
          <h1 className="text-2xl md:text-3xl font-bold text-white">{user?.name || 'Anime Fan'}</h1>
          <p className="text-gray-400 text-sm flex items-center justify-center md:justify-start gap-2">
            <Shield className="w-4 h-4" />
            {user?.email || 'fan@kizora.app'}
          </p>
          <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-2">
            <span className="px-3 py-1 text-xs font-medium rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/50">
              <Star className="w-3 h-3 inline mr-1" />
              VIP Member
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-700/30 text-purple-300 border border-purple-700/50 hover:bg-purple-600/40 transition-colors"
          >
            <Settings className="w-4 h-4" />
            Edit Profile
          </button>
          {user && (
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-900/20 text-red-300 border border-red-700/50 hover:bg-red-900/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          )}
        </div>
      </div>

      {/* Profile Edit Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur flex items-center justify-center p-4">
          <div className="glass rounded-3xl p-6 w-full max-w-md border border-[var(--color-global-border-color)]">
            <h3 className="text-xl font-bold text-white mb-4">Edit Profile</h3>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-purple-900/30 text-white border border-purple-700/50 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-accent)]"
                  disabled={!isEditing}
                  placeholder="Enter your name"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-purple-900/30 text-white border border-purple-700/50 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-accent)]"
                  disabled={!isEditing}
                  placeholder="Enter your email"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800/30 text-gray-300 hover:text-white border border-gray-700/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-medium hover:scale-105 transition-transform shadow-glow"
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
        <div className="glass rounded-3xl border border-[var(--color-global-border-color)] p-6 space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-purple-700/30 pb-3">
            <User className="w-5 h-5 text-purple-400" />
            Account Details
          </h2>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-gray-400 mb-1">Display Name</p>
              <p className="text-white font-medium">{name || 'Anime Fan'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Email Address</p>
              <p className="text-white font-medium">{email || 'fan@kizora.app'}</p>
            </div>
          </div>
        </div>

        {/* Playback & Preferences Card */}
        <div className="glass rounded-3xl border border-[var(--color-global-border-color)] p-6 space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 border-b border-purple-700/30 pb-3">
            <Settings className="w-5 h-5 text-purple-400" />
            Playback Preferences
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-900/20 border border-purple-700/30">
              <div>
                <p className="font-medium text-white flex items-center gap-2">
                  {settings.autoplay ? <Play className="w-4 h-4 text-purple-400" /> : <Pause className="w-4 h-4 text-purple-400" />}
                  Autoplay Episodes
                </p>
                <p className="text-xs text-gray-400">Automatically play the next episode</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoplay}
                onChange={(e) => updateSetting('autoplay', e.target.checked)}
                className="w-5 h-5 accent-[var(--color-primary-accent)] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-900/20 border border-purple-700/30">
              <div>
                <p className="font-medium text-white flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-purple-400" />
                  Skip Intro
                </p>
                <p className="text-xs text-gray-400">Automatically skip anime openings</p>
              </div>
              <input
                type="checkbox"
                checked={settings.skipIntro}
                onChange={(e) => updateSetting('skipIntro', e.target.checked)}
                className="w-5 h-5 accent-[var(--color-primary-accent)] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-900/20 border border-purple-700/30">
              <div>
                <p className="font-medium text-white flex items-center gap-2">
                  {theme === 'dark' ? <Moon className="w-4 h-4 text-purple-400" /> : <Sun className="w-4 h-4 text-purple-400" />}
                  {theme === 'dark' ? 'Dark Theme' : 'Light Theme'}
                </p>
                <p className="text-xs text-gray-400">Toggle visual theme</p>
              </div>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg bg-purple-700/30 text-purple-300 border border-purple-700/50 hover:bg-purple-600/40 transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
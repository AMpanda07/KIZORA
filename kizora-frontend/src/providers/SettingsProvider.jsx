import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const SettingsContext = createContext(null);

const defaultSettings = {
  autoplay: true,
  skipIntro: false,
  videoQuality: 'auto',
  subtitlesEnabled: true,
  subtitleLanguage: 'en',
  playbackSpeed: 1,
  theaterMode: false,
  lightsOut: false,
};

function loadSettings() {
  if (typeof window === 'undefined') return defaultSettings;
  try {
    const stored = localStorage.getItem('kizora-settings');
    if (!stored) return defaultSettings;
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === 'object' ? { ...defaultSettings, ...parsed } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem('kizora-settings', JSON.stringify(settings));
    } catch {
      /* ignore storage errors */
    }
  }, [settings]);

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(defaultSettings);
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}

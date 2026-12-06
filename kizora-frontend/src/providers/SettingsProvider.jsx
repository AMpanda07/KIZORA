import React from 'react';

const SettingsContext = React.createContext();

const defaultSettings = {
  theme: 'dark',
  autoplayNext: true,
  autoPlay: true,
  defaultQuality: 'auto',
  preferredProvider: 'auto',
  compactCards: false,
  reduceAnimations: false,
  theaterMode: false,
  lightsOut: false,
  showSkipSeconds: 10,
  showNotifications: true,
};

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = React.useState(() => {
    try {
      const saved = localStorage.getItem('kizora_settings');
      return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  React.useEffect(() => {
    try {
      localStorage.setItem('kizora_settings', JSON.stringify(settings));
    } catch {}
  }, [settings]);

  const updateSetting = React.useCallback((key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const resetSettings = React.useCallback(() => {
    setSettings(defaultSettings);
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = React.useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
};
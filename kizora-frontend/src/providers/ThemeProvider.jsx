import React, { createContext, useContext } from 'react';

const ThemeContext = createContext();
const SettingsContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark');

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    primaryAccent: '#b5a8ff',
    textColor: '#e4e4e7',
    background: '#0a0a0f',
  });

  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
import React from 'react';

const AuthContext = React.createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(true);

  // Check for existing auth token on mount
  React.useEffect(() => {
    const token = localStorage.getItem('kizora_auth_token');
    if (token) {
      // Validate token (would call API in real implementation)
      setUser({ token, isAuthed: true });
    }
    setIsLoading(false);
  }, []);

  const login = React.useCallback((token) => {
    localStorage.setItem('kizora_auth_token', token);
    setUser({ token, isAuthed: true });
  }, []);

  const logout = React.useCallback(() => {
    localStorage.removeItem('kizora_auth_token');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
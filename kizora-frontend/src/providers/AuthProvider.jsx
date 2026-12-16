import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('kizora-user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch {
      try {
        localStorage.removeItem('kizora-user');
      } catch {
        /* ignore */
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((userData) => {
    const userObj = { ...userData, id: userData.id || userData._id };
    setUser(userObj);
    try {
      localStorage.setItem('kizora-user', JSON.stringify(userObj));
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem('kizora-user');
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

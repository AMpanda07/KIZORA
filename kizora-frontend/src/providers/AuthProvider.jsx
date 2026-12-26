import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const login = async (credentials) => {
    // Simulated login - in real app would call API
    await new Promise(resolve => setTimeout(resolve, 1000));
    setUser({
      id: 1,
      name: credentials.email.includes('@') ? 'User' : 'Guest',
      email: credentials.email,
      authenticated: true,
    });
    setLoading(false);
  };

  const signup = async (userData) => {
    // Simulated signup
    await new Promise(resolve => setTimeout(resolve, 1000));
    setUser({
      id: Math.floor(Math.random() * 10000),
      name: userData.name,
      email: userData.email,
      authenticated: true,
    });
    setLoading(false);
  };

  const logout = () => {
    setUser(null);
    setLoading(false);
  };

  const value = { user, loading, login, signup, logout };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

export default AuthProvider;
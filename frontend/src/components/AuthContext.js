import React, { createContext, useContext, useState, useCallback } from 'react';
import { api, setToken, clearToken, getStoredUser, setStoredUser } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    setToken(res.token); setStoredUser(res.user); setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (username, email, password) => {
    const res = await api.register({ username, email, password });
    setToken(res.token); setStoredUser(res.user); setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => { clearToken(); setUser(null); }, []);

  const refreshUser = useCallback(async () => {
    try { const u = await api.getMe(); setStoredUser(u); setUser(u); return u; } catch(e) { return null; }
  }, []);

  const updateUser = useCallback((u) => { setStoredUser(u); setUser(u); }, []);

  const isModOrAdmin = user && (user.role === 'moderator' || user.role === 'admin');
  const isAdmin = user && user.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, login, register, logout, refreshUser, updateUser, isModOrAdmin, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }

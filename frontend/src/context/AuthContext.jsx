import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      connectSocket(token);
    } catch {
      localStorage.removeItem('accessToken');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
    return () => disconnectSocket();
  }, [loadUser]);

  const login = async (email, password, location = 'Unknown') => {
    const { data } = await api.post('/auth/login', { email, password, location });
    if (data.requiresMfa) return { requiresMfa: true, userId: data.userId };
    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
    connectSocket(data.accessToken);
    return { success: true };
  };

  const verifyMfa = async (userId, token) => {
    const { data } = await api.post('/auth/mfa/verify', { userId, token });
    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
    connectSocket(data.accessToken);
    return data;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('accessToken');
      setUser(null);
      disconnectSocket();
    }
  };

  const forgotPassword = (email) => api.post('/auth/forgot-password', { email });
  const resetPassword = (token, password) => api.post('/auth/reset-password', { token, password });

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, verifyMfa, forgotPassword, resetPassword, loadUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

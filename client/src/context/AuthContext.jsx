import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) { api.defaults.headers.common['Authorization'] = `Bearer ${token}`; fetchProfile(); }
    else setLoading(false);
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/auth/profile');
      setUser(res.data.data.user);
      setWallet(res.data.data.wallet);
    } catch { logout(); } finally { setLoading(false); }
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user: u } = res.data.data;
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(u);
    await fetchProfile();
    return u;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    const { token, user: u } = res.data.data;
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(u);
    await fetchProfile();
    return u;
  };

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    setUser(null); setWallet(null);
  }, []);

  const refreshWallet = useCallback(async () => {
    try { const r = await api.get('/wallet/balance'); setWallet(r.data.data); } catch {}
  }, []);

  return (
    <AuthContext.Provider value={{ user, wallet, loading, login, register, logout, refreshWallet, fetchProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

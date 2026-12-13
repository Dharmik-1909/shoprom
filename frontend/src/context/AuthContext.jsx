import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';
const Ctx = createContext();
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false)); }, []);
  const login = async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); setUser(data.user); return data.user; };
  const register = async (form) => { const { data } = await api.post('/auth/register', form); setUser(data.user); return data.user; };
  const logout = async () => { await api.post('/auth/logout').catch(() => {}); setUser(null); };
  return <Ctx.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</Ctx.Provider>;
}

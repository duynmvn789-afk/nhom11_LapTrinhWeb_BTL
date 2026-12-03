import { createContext, useContext, useEffect, useState } from 'react';
import api, { AUTH_STORAGE_KEY, TOKEN_STORAGE_KEY } from '../services/api';
import { store } from '../store';
import { clearCart } from '../store/bookingCartSlice';

const AuthContext = createContext(null);

function loadStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const saved = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!token || !saved) return { user: null, token: null };
    return { user: JSON.parse(saved), token };
  } catch {
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }) {
  const initial = loadStoredSession();
  const [user, setUser] = useState(initial.user);
  const [token, setToken] = useState(initial.token);
  const [checking, setChecking] = useState(Boolean(initial.token));

  const persistSession = (nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken ?? null);

    if (nextUser && nextToken) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  };

  useEffect(() => {
    if (!token) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      setUser(null);
      setChecking(false);
      return;
    }

    let active = true;
    api
      .get('/users/me')
      .then((res) => {
        if (active && res.data?.user) {
          persistSession(res.data.user, token);
        }
      })
      .catch(() => {
        if (active) persistSession(null, null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    store.dispatch(clearCart());
    persistSession(res.data.user, res.data.token);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    store.dispatch(clearCart());
    persistSession(res.data.user, res.data.token);
    return res.data.user;
  };

  const updateProfile = async (payload) => {
    const res = await api.put('/users/me', payload);
    persistSession(res.data.user, token);
    return res.data.user;
  };

  const deleteAccount = async () => {
    await api.delete('/users/me');
    store.dispatch(clearCart());
    persistSession(null, null);
  };

  const logout = () => {
    store.dispatch(clearCart());
    persistSession(null, null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        checking,
        isAuthenticated: Boolean(user && token),
        isOwner: user?.role === 'owner',
        login,
        register,
        updateProfile,
        deleteAccount,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
}

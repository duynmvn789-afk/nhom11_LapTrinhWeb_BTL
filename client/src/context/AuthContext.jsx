import { createContext, useContext, useEffect, useState } from 'react';
import api, { AUTH_STORAGE_KEY } from '../services/api';
import { store } from '../store';
import { clearCart } from '../store/bookingCartSlice';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [checking, setChecking] = useState(Boolean(user));

  const persistUser = (nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  useEffect(() => {
    if (!user?._id) {
      setChecking(false);
      return;
    }
    let active = true;
    api
      .get('/users/me')
      .then((res) => {
        if (active && res.data?.user) {
          persistUser(res.data.user);
        }
      })
      .catch(() => {
        if (active) persistUser(null);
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
    persistUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    store.dispatch(clearCart());
    persistUser(res.data.user);
    return res.data.user;
  };

  const updateProfile = async (payload) => {
    const res = await api.put('/users/me', payload);
    persistUser(res.data.user);
    return res.data.user;
  };

  const deleteAccount = async () => {
    await api.delete('/users/me');
    store.dispatch(clearCart());
    persistUser(null);
  };

  const logout = () => {
    store.dispatch(clearCart());
    persistUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        checking,
        isAuthenticated: Boolean(user),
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

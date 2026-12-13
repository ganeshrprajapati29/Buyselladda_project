import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { playNotify } from '../lib/sound';
import toast from 'react-hot-toast';
import api, { getToken, setToken } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const [loginOpen, setLoginOpen] = useState(false);
  const [unreadChats, setUnreadChats] = useState(0);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  const refreshCounts = useCallback(async () => {
    if (!getToken()) return;
    try {
      const [c, n] = await Promise.all([api.get('/chats/unread-count'), api.get('/notifications')]);
      setUnreadChats(c.data.count);
      setUnreadNotifs(n.data.unread);
    } catch { /* ignore */ }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setUnreadChats(0);
    setUnreadNotifs(0);
    disconnectSocket();
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch((e) => { if (e.response?.status === 401) setToken(null); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => logout();
    window.addEventListener('bsa:logout', onLogout);
    return () => window.removeEventListener('bsa:logout', onLogout);
  }, [logout]);

  useEffect(() => {
    if (!user) return;
    refreshCounts();
    const s = connectSocket();
    if (!s) return;
    const onMsg = ({ message }) => {
      if (String(message.sender) !== String(user._id)) { setUnreadChats((n) => n + 1); playNotify(); }
    };
    const onNotif = (n) => {
      setUnreadNotifs((x) => x + 1);
      if (!String(n?.title || '').startsWith('New message')) playNotify();
      if (n?.title && !String(n.title).startsWith('New message')) toast(n.title, { icon: '🔔' });
    };
    const onBanned = () => {
      toast.error('Your account has been suspended');
      logout();
    };
    s.on('message:new', onMsg);
    s.on('notification', onNotif);
    s.on('banned', onBanned);
    return () => {
      s.off('message:new', onMsg);
      s.off('notification', onNotif);
      s.off('banned', onBanned);
    };
  }, [user, refreshCounts, logout]);

  const login = (token, u) => {
    setToken(token);
    setUser(u);
    setLoginOpen(false);
  };

  // Runs fn if logged in, otherwise opens the login modal
  const requireAuth = (fn) => {
    if (user) return fn?.();
    setLoginOpen(true);
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, login, logout, loginOpen, setLoginOpen, requireAuth, unreadChats, setUnreadChats, unreadNotifs, setUnreadNotifs, refreshCounts }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

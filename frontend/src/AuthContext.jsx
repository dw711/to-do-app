/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react';
import { apiJson, clearToken, getToken, setToken } from './api';
import { disableDemo, enableDemo, isDemoActive, urlRequestsDemo } from './services/demoMode';

const AuthContext = createContext(null);

// Stand-in user shown in the top bar during demo mode.
const DEMO_USER = { id: 0, display_name: 'Guest', email: null };

export function AuthProvider({ children }) {
  // Demo mode wins over a stored login token, so ?demo=1 always shows the demo.
  const [demo, setDemo] = useState(() => {
    if (urlRequestsDemo()) enableDemo();
    return isDemoActive();
  });
  const [token, setAuthToken] = useState(getToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token) && !demo);

  useEffect(() => {
    if (!token || demo) {
      return;
    }
    apiJson('/api/auth/me')
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => {
        clearToken();
        setAuthToken(null);
      })
      .finally(() => setLoading(false));
  }, [token, demo]);

  async function authenticate(path, credentials) {
    const result = await apiJson(path, { method: 'POST', body: JSON.stringify(credentials) });
    setToken(result.token);
    setAuthToken(result.token);
    setUser(result.user);
  }

  function logout() {
    clearToken();
    setAuthToken(null);
    setUser(null);
    window.location.replace('/login');
  }

  function startDemo() {
    enableDemo();
    setDemo(true);
  }

  // Full reload so no demo state lingers in React; demo data stays in storage.
  function exitDemo() {
    disableDemo();
    window.location.replace('/login');
  }

  return (
    <AuthContext.Provider value={{
      token, loading, demo,
      user: demo ? DEMO_USER : user,
      // Either a real login or demo mode lets you into the board.
      isSignedIn: demo || Boolean(token),
      login: credentials => authenticate('/api/auth/login', credentials),
      signup: credentials => authenticate('/api/auth/register', credentials),
      logout: demo ? exitDemo : logout,
      startDemo,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

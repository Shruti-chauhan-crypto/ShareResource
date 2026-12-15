import { createContext, useContext, useEffect, useState } from 'react';
import api, { tokenKey } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!sessionStorage.getItem(tokenKey));
  const [error, setError] = useState('');

  function logout() {
    sessionStorage.removeItem(tokenKey);
    setUser(null);
    setError('');
  }

  useEffect(() => {
    function expired() {
      setUser(null);
      setError('Your session has expired. Please sign in again.');
    }
    window.addEventListener('borrowhub:session-expired', expired);
    if (sessionStorage.getItem(tokenKey)) {
      api.get('/auth/me')
        .then(({ data }) => setUser(data.user))
        .catch(err => {
          if (err.response?.status !== 401) {
            setError(err.response?.data?.message || 'Unable to restore your session. Refresh to retry.');
          }
        })
        .finally(() => setChecking(false));
    }
    return () => window.removeEventListener('borrowhub:session-expired', expired);
  }, []);

  async function authenticate(endpoint, fields) {
    setError('');
    const { data } = await api.post(endpoint, fields);
    sessionStorage.setItem(tokenKey, data.token);
    setUser(data.user);
  }

  const value = {
    user, error, logout,
    login: fields => authenticate('/auth/login', fields),
    register: fields => authenticate('/auth/register', fields)
  };
  if (checking) return <p role="status" className="mt-24 text-center">Checking your session…</p>;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

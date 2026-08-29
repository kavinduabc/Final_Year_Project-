import { createContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth] = useState(() => {
    const savedToken = localStorage.getItem('ecg_token');
    const savedUser = localStorage.getItem('ecg_user');
    if (savedToken && savedUser) {
      try {
        return { token: savedToken, user: JSON.parse(savedUser) };
      } catch {
        localStorage.removeItem('ecg_token');
        localStorage.removeItem('ecg_user');
      }
    }
    return { token: null, user: null };
  });
  const [user, setUser] = useState(auth.user);
  const [token, setToken] = useState(auth.token);
  const loading = false;

  const login = (tokenValue, userData) => {
    localStorage.setItem('ecg_token', tokenValue);
    localStorage.setItem('ecg_user', JSON.stringify(userData));
    setToken(tokenValue);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('ecg_token');
    localStorage.removeItem('ecg_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;

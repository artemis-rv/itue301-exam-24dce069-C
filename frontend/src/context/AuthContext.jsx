import { createContext, useContext, useState } from 'react';

const STORAGE_KEY = 'swiftparcel-auth';
const LOGGED_OUT = { customer: null, token: null, role: null };

const AuthContext = createContext(null);

// Where each role lands after login
export function homeFor(role) {
  return role === 'customer' ? '/my-parcels' : '/agent';
}

// A JWT is header.payload.signature. The payload is base64 and holds "exp",
// the expiry time in seconds. This only reads it; the server still verifies it.
function isExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

// The session is kept in localStorage, so it survives a refresh, a new tab
// and a browser restart, until the 1-hour token expires or the user logs out.
function readSavedAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.token && !isExpired(saved.token)) return saved;
  } catch {
    // corrupted value: fall through and start logged out
  }
  localStorage.removeItem(STORAGE_KEY);
  return LOGGED_OUT;
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readSavedAuth);

  function login(customer, token) {
    const next = { customer, token, role: customer.role };
    setAuth(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function logout() {
    setAuth(LOGGED_OUT);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

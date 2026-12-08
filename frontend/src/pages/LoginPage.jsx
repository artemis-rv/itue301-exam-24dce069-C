import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth, homeFor } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Already logged in: go straight to the user's own panel
  if (auth.token) {
    return <Navigate to={homeFor(auth.role)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isRegister) {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: { name, email, password, phone },
        });
      }
      const data = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
      auth.login(data.customer, data.token);
      navigate(homeFor(data.customer.role));
    } catch (err) {
      setError([err.message, ...(err.errors || [])].join(' '));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page page-narrow">
      <div className="card">
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="page-subtitle">Book a parcel and track it from pickup to doorstep.</p>

        <form className="form" onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label>
                Full name
                <input value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label>
                Phone (optional)
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
            </>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={isRegister ? 8 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
          </label>

          {error && <p className="alert alert-error">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>

        <button type="button" className="link-button" onClick={() => setIsRegister(!isRegister)}>
          {isRegister ? 'Already have an account? Log in' : 'New to SwiftParcel? Create an account'}
        </button>
      </div>
    </section>
  );
}

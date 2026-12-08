import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        <span className="brand-mark">SP</span> SwiftParcel
      </Link>

      {token && (
        <nav className="nav-links">
          {role === 'customer' ? (
            <>
              <Link to="/book">Book Parcel</Link>
              <Link to="/my-parcels">My Parcels</Link>
            </>
          ) : (
            <Link to="/agent">Agent Panel</Link>
          )}
          <span className="nav-user">{customer.name}</span>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Logout
          </button>
        </nav>
      )}
    </header>
  );
}

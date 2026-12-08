import { Navigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';

// <ProtectedRoute roles={['customer']}>        customer pages
// <ProtectedRoute roles={['agent', 'admin']}>  Agent Panel
export default function ProtectedRoute({ children, roles }) {
  const auth = useAuth();

  // Not logged in: back to the login page
  if (!auth.token) {
    return <Navigate to="/" replace />;
  }

  // Logged in with the wrong role: send them to their own panel.
  // A customer opening /agent therefore lands on /my-parcels.
  if (roles && !roles.includes(auth.role)) {
    return <Navigate to={homeFor(auth.role)} replace />;
  }

  return children;
}

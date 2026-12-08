import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ParcelCard from '../components/ParcelCard.jsx';

const STATUS_OPTIONS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    async function loadParcels() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/parcels/my', { token });
        setParcels(data.parcels);
      } catch (err) {
        if (err.status === 401) {
          // Token missing, invalid or expired: log out and go back to login
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        // Runs on success and on failure, so the loader always goes away
        setLoading(false);
      }
    }

    loadParcels();
  }, [token]);

  // ParcelCard gives us the trackingId; the API route needs the parcel's _id
  async function handleCancel(trackingId) {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    setError('');
    try {
      const data = await apiRequest(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token });
      // Replace only the cancelled parcel in state. No full re-fetch.
      setParcels(parcels.map((p) => (p._id === data.parcel._id ? data.parcel : p)));
    } catch (err) {
      setError(err.message);
    }
  }

  // Derived at render time. The full list stays in state, so changing the
  // filter never triggers a new API request.
  const visibleParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>My parcels</h1>
          <p className="page-subtitle">Track every parcel you have booked.</p>
        </div>

        <label className="filter">
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p className="loader">Loading your parcels…</p>}
      {error && <p className="alert alert-error">{error}</p>}

      {!loading && !error && visibleParcels.length === 0 && (
        <div className="card placeholder">
          <p>
            {parcels.length === 0
              ? 'You have not booked any parcels yet.'
              : 'No parcels match this status.'}
          </p>
          <Link to="/book" className="btn btn-primary">
            Book a parcel
          </Link>
        </div>
      )}

      <div className="parcel-grid">
        {visibleParcels.map((parcel) => (
          <ParcelCard
            key={parcel._id}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </section>
  );
}

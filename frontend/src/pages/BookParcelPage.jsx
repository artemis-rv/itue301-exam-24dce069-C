import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { calculateCharge } from '../utils/charge.js';

export default function BookParcelPage() {
  const { token } = useAuth();

  // Controlled inputs: React state is the single source of truth for the form
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  // Derived during render from the other state values (not stored in its own state)
  const weight = Number(weightKg);
  const estimate = weight > 0 ? calculateCharge(weight, serviceType) : 0;

  useEffect(() => {
    apiRequest('/hubs')
      .then((data) => setHubs(data.hubs))
      .catch(() => setError('Unable to load hubs. Please refresh the page.'));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setBookedTrackingId('');

    try {
      const data = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: { originHubId, destinationCity, weightKg: weight, serviceType },
      });
      setBookedTrackingId(data.parcel.trackingId);
      setDestinationCity('');
      setWeightKg('');
    } catch (err) {
      setError([err.message, ...(err.errors || [])].join(' '));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page page-narrow">
      <div className="card">
        <h1>Book a parcel</h1>
        <p className="page-subtitle">Fill in the details and we will pick it up from the hub.</p>

        <form className="form" onSubmit={handleSubmit}>
          <label>
            Origin hub
            <select value={originHubId} onChange={(e) => setOriginHubId(e.target.value)} required>
              <option value="">Select a hub</option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                  {hub.name}, {hub.city}
                  {hub.isOperational ? '' : ' (not operational)'}
                </option>
              ))}
            </select>
          </label>

          <label>
            Destination city
            <input
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Surat"
              required
            />
          </label>

          <label>
            Weight (kg)
            <input
              type="number"
              min="0.1"
              max="30"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="0.1 to 30"
              required
            />
          </label>

          <label>
            Service type
            <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
              <option value="standard">Standard</option>
              <option value="express">Express (1.5×)</option>
            </select>
          </label>

          <p className="estimate">
            Estimated charge: <strong>₹{estimate}</strong>
          </p>

          {error && <p className="alert alert-error">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Booking…' : 'Book parcel'}
          </button>
        </form>

        {bookedTrackingId && (
          <p className="alert alert-success">
            Parcel booked. Your tracking ID is <strong>{bookedTrackingId}</strong>.{' '}
            <Link to="/my-parcels">View my parcels</Link>
          </p>
        )}
      </div>
    </section>
  );
}

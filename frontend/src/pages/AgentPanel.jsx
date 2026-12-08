import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUS_COLORS } from '../components/ParcelCard.jsx';

// Same order as the server. A parcel can only move one step forward.
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

// Returns the next status, or undefined for delivered and cancelled parcels
function nextStatus(status) {
  const index = FLOW.indexOf(status);
  return index === -1 ? undefined : FLOW[index + 1];
}

// Loaded lazily (see App.jsx), so this code is downloaded only when /agent is opened.
export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const parcelData = await apiRequest('/parcels', { token });
        const hubData = await apiRequest('/hubs');
        setParcels(parcelData.parcels);
        setHubs(hubData.hubs);
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load agent data. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [token]);

  async function handleMove(parcel) {
    setError('');
    try {
      const data = await apiRequest(`/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus(parcel.status) },
      });
      // Update only this parcel's status in state. No full re-fetch.
      setParcels(
        parcels.map((p) => (p._id === parcel._id ? { ...p, status: data.parcel.status } : p))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleHub(hubId) {
    setError('');
    try {
      const data = await apiRequest(`/hubs/${hubId}`, { method: 'PATCH', token });
      setHubs(hubs.map((h) => (h._id === hubId ? data.hub : h)));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="page">
      <h1>Agent Panel</h1>
      <p className="page-subtitle">Move parcels forward and manage hubs.</p>

      {loading && <p className="loader">Loading parcels…</p>}
      {error && <p className="alert alert-error">{error}</p>}

      {!loading && (
        <>
          <div className="card">
            <h2>Status updates</h2>
            {parcels.length === 0 ? (
              <p className="muted">No parcels have been booked yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Customer</th>
                      <th>Route</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => (
                      <tr key={parcel._id}>
                        <td className="tracking-id">{parcel.trackingId}</td>
                        <td>{parcel.customerId ? parcel.customerId.name : 'Unknown'}</td>
                        <td>
                          {parcel.originHubId ? parcel.originHubId.city : 'Unknown'} →{' '}
                          {parcel.destinationCity}
                        </td>
                        <td>
                          <span
                            className="badge"
                            style={{ backgroundColor: STATUS_COLORS[parcel.status] }}
                          >
                            {parcel.status}
                          </span>
                        </td>
                        <td>
                          {nextStatus(parcel.status) ? (
                            <button
                              type="button"
                              className="btn btn-small"
                              onClick={() => handleMove(parcel)}
                            >
                              Mark {nextStatus(parcel.status)}
                            </button>
                          ) : (
                            <span className="muted">No action</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h2>Hubs</h2>
            <ul className="hub-list">
              {hubs.map((hub) => (
                <li key={hub._id}>
                  <span>
                    <strong>{hub.name}</strong>, {hub.city} ({hub.pincode})
                  </span>
                  <span className={hub.isOperational ? 'hub-open' : 'hub-closed'}>
                    {hub.isOperational ? 'Operational' : 'Not operational'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {hub.isOperational ? 'Close hub' : 'Open hub'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

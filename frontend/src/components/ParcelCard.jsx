// Colour-map: one colour per status
export const STATUS_COLORS = {
  booked: '#2563eb', // blue
  'in-transit': '#ea580c', // orange
  'out-for-delivery': '#7c3aed', // purple
  delivered: '#16a34a', // green
  cancelled: '#6b7280', // grey
};

// Presentational component: it only shows the data it is given.
// It never calls the API; the parent decides what onCancel does.
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  return (
    <article className="parcel-card">
      <div className="parcel-top">
        <span className="tracking-id">{trackingId}</span>
        <span className="badge" style={{ backgroundColor: STATUS_COLORS[status] }}>
          {status}
        </span>
      </div>

      <h3 className="parcel-city">
        To {destinationCity}
        {serviceType === 'express' && <span className="tag-express">EXPRESS</span>}
      </h3>

      <dl className="parcel-details">
        <div>
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd>{serviceType}</dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd>₹{charge}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <button type="button" className="btn btn-danger" onClick={() => onCancel(trackingId)}>
          Cancel
        </button>
      )}
    </article>
  );
}

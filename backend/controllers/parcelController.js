const crypto = require('crypto');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const calculateCharge = require('../utils/charge');
const parcelEvents = require('../events/parcelEvents');

// A parcel may only move one step to the right in this list
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

// Sent when another request changed the parcel between our check and our update
const STALE_MESSAGE = 'This parcel was just updated by someone else. Please refresh and try again.';

// Example: SP1765180800000042  (SP + timestamp + 3 random digits)
function generateTrackingId() {
  const random = String(crypto.randomInt(0, 1000)).padStart(3, '0');
  return `SP${Date.now()}${random}`;
}

// POST /api/v1/parcels  (customer)
async function bookParcel(req, res) {
  const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

  const customer = await Customer.findById(req.user.id);
  if (!customer) {
    return res.status(401).json({ success: false, message: 'Account no longer exists' });
  }

  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational) {
    return res
      .status(400)
      .json({ success: false, message: 'Origin hub does not exist or is not operational' });
  }

  // charge, trackingId, customerId and status are set by the server.
  // Anything the client sends for them is ignored.
  const parcel = await Parcel.create({
    trackingId: generateTrackingId(),
    customerId: req.user.id,
    originHubId,
    destinationCity,
    weightKg,
    serviceType,
    charge: calculateCharge(weightKg, serviceType),
  });

  res.status(201).json({ success: true, parcel });

  // Fire and forget: the listener does the slow SMS work in the background
  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email,
  });
}

// GET /api/v1/parcels/my  (customer)
async function getMyParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');

  res.status(200).json({ success: true, parcels });
}

// GET /api/v1/parcels  (agent, admin) every parcel, newest first
async function getAllParcels(req, res) {
  const parcels = await Parcel.find()
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city')
    .populate('customerId', 'name email');

  res.status(200).json({ success: true, parcels });
}

// PATCH /api/v1/parcels/:id/cancel  (owner only)
async function cancelParcel(req, res) {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }

  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own parcel' });
  }

  if (parcel.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: `A parcel that is ${parcel.status} cannot be cancelled`,
    });
  }

  // Atomic update: the filter repeats the status check inside MongoDB, so the
  // cancel only happens if the parcel is still 'booked' at that exact moment.
  const cancelled = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: 'booked' },
    { status: 'cancelled' },
    { returnDocument: 'after' }
  ).populate('originHubId', 'name city');

  if (!cancelled) {
    return res.status(409).json({ success: false, message: STALE_MESSAGE });
  }

  res.status(200).json({ success: true, parcel: cancelled });
}

// PATCH /api/v1/parcels/:id/status  (agent, admin)  body: { "status": "in-transit" }
async function updateStatus(req, res) {
  const newStatus = req.body ? req.body.status : undefined;

  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }

  const currentIndex = FLOW.indexOf(parcel.status);
  const newIndex = FLOW.indexOf(newStatus);

  // currentIndex is -1 for a cancelled parcel, which can never move again
  if (currentIndex === -1 || newIndex !== currentIndex + 1) {
    return res.status(400).json({
      success: false,
      message: `Cannot move a parcel from ${parcel.status} to ${newStatus}`,
    });
  }

  // Atomic update: MongoDB changes the status only if it is still the one we
  // just checked. If two agents click at the same instant, one request matches
  // and the other finds nothing, so nobody silently overwrites anybody.
  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: parcel.status },
    { status: newStatus },
    { returnDocument: 'after' }
  );

  if (!updated) {
    return res.status(409).json({ success: false, message: STALE_MESSAGE });
  }

  res.status(200).json({ success: true, parcel: updated });
}

module.exports = { bookParcel, getMyParcels, getAllParcels, cancelParcel, updateStatus };

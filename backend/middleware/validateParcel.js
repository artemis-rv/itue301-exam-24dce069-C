const SERVICE_TYPES = ['standard', 'express'];

// Checks the POST /parcels body and answers 400 before any database call.
function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (typeof originHubId !== 'string' || originHubId.trim() === '') {
    errors.push('originHubId is required');
  }
  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    errors.push('destinationCity must be a non-empty string');
  }
  if (typeof weightKg !== 'number' || Number.isNaN(weightKg)) {
    errors.push('weightKg must be a number');
  }
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    errors.push('serviceType must be standard or express');
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Invalid parcel data', errors });
  }
  next();
}

module.exports = validateParcel;

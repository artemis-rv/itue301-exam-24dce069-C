// Global error handler (registered last). Turns database errors into clear JSON.
// The stack trace is logged on the server only and never sent to the client.
function errorHandler(err, req, res, next) {
  // Mongoose schema validation failed (required, enum, min/max, match)
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  // Unique index broken, e.g. email already registered
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    return res.status(409).json({ success: false, message: `This ${field} is already registered` });
  }

  // Value could not be converted, e.g. a malformed ObjectId in the URL
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }

  // Request body was not valid JSON
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body is not valid JSON' });
  }

  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error' });
}

module.exports = errorHandler;

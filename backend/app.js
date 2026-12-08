const express = require('express');
const cors = require('cors');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

const app = express();

// Order matters: logger → body parser → routers → 404 → error handler
app.use(requestLogger);
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

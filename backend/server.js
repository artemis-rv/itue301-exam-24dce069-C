require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

// Registers the 'parcel-booked' listener once, at server start
require('./listeners/notificationListener');

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('MONGO_URI and JWT_SECRET must be set in .env (see .env.example)');
  process.exit(1);
}

connectDB()
  .then(() => {
    // Express 5 passes a listen error (for example: port already in use) to this callback
    app.listen(PORT, (err) => {
      if (err) {
        console.error(`Could not start the API on port ${PORT}: ${err.message}`);
        process.exit(1);
      }
      console.log(`SwiftParcel API running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });

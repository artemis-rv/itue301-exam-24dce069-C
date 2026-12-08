const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending an SMS that takes 2 seconds.
// It runs in the background, after the API has already answered the customer.
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId} -> ${email}`);
    await delay(2000);
    console.log(
      `[NOTIFY] done  ${new Date().toISOString()} ${trackingId} SMS sent (parcel to ${destinationCity})`
    );
  } catch (err) {
    // A failed notification must never crash the server
    console.error(`[NOTIFY] failed ${trackingId}: ${err.message}`);
  }
});

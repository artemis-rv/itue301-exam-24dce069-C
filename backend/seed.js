// Seeds 3 hubs (one not operational) and the agent account.
// Run with: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const hubs = [
  { name: 'Anand Central Hub', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Vadodara West Hub', city: 'Vadodara', pincode: '390007', isOperational: true },
  { name: 'Nadiad Depot', city: 'Nadiad', pincode: '387001', isOperational: false },
];

async function seed() {
  await connectDB();

  // Upsert by name: running the seed again keeps the same hub ids,
  // so parcels that already point to a hub are never left without one.
  for (const hub of hubs) {
    await Hub.findOneAndUpdate({ name: hub.name }, hub, { upsert: true, runValidators: true });
  }
  console.log(`Seeded ${hubs.length} hubs`);

  // The register endpoint always creates customers, so the agent is created here.
  const { AGENT_EMAIL, AGENT_PASSWORD } = process.env;
  if (AGENT_EMAIL && AGENT_PASSWORD) {
    const password = await bcrypt.hash(AGENT_PASSWORD, 10);
    await Customer.findOneAndUpdate(
      { email: AGENT_EMAIL.toLowerCase() },
      { name: 'Delivery Agent', email: AGENT_EMAIL, password, role: 'agent' },
      { upsert: true, runValidators: true }
    );
    console.log(`Agent account ready: ${AGENT_EMAIL}`);
  } else {
    console.log('AGENT_EMAIL / AGENT_PASSWORD not set in .env, agent account skipped');
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});

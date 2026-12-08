const Hub = require('../models/Hub');
const cache = require('../utils/cache');

const HUBS_CACHE_KEY = 'hubs:all';

// GET /api/v1/hubs
async function getHubs(req, res) {
  const cachedHubs = cache.get(HUBS_CACHE_KEY);

  if (cachedHubs) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ success: true, hubs: cachedHubs });
  }

  const hubs = await Hub.find().sort({ name: 1 }).lean();
  cache.set(HUBS_CACHE_KEY, hubs);

  res.set('X-Cache', 'MISS');
  res.status(200).json({ success: true, hubs });
}

// PATCH /api/v1/hubs/:id  (agent) flips isOperational
async function toggleHub(req, res) {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found' });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();

  // The cached list is now out of date, so the next GET must read MongoDB again
  cache.del(HUBS_CACHE_KEY);

  res.status(200).json({ success: true, hub });
}

module.exports = { getHubs, toggleHub };

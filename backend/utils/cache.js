const NodeCache = require('node-cache');

// One shared in-memory cache. Every entry expires after 60 seconds.
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;

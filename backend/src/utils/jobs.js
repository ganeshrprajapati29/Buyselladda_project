const Ad = require('../models/Ad');

// Expire old ads and end finished featured boosts. Runs every 30 minutes.
async function runJobs() {
  const now = new Date();
  await Ad.updateMany({ status: 'active', expiresAt: { $lt: now } }, { status: 'expired' });
  await Ad.updateMany(
    { isFeatured: true, featuredUntil: { $ne: null, $lt: now } },
    { isFeatured: false, featuredUntil: null }
  );
}

function startJobs() {
  runJobs().catch((e) => console.error('job error', e.message));
  setInterval(() => runJobs().catch((e) => console.error('job error', e.message)), 30 * 60 * 1000);
}

module.exports = { startJobs, runJobs };

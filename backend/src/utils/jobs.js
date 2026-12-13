const Ad = require('../models/Ad');

// Expire old ads and end finished featured boosts. Runs every 30 minutes.
async function runJobs() {
  const now = new Date();
  // scheduled auto-boosts from boost packages
  const due = await Ad.find({ status: 'active', 'boost.remaining': { $gt: 0 }, 'boost.nextAt': { $ne: null, $lte: now } }).select('boost');
  for (const ad of due) {
    const left = ad.boost.remaining - 1;
    await Ad.updateOne({ _id: ad._id }, { bumpedAt: now, 'boost.remaining': left, 'boost.nextAt': left > 0 ? new Date(now.getTime() + (ad.boost.everyDays || 1) * 864e5) : null });
  }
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

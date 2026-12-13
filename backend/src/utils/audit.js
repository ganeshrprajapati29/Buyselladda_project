const { ActivityLog } = require('../models');

// Fire-and-forget admin activity log
function audit(req, action, target = '', details = '') {
  ActivityLog.create({ admin: req.user?._id, action, target: String(target), details: String(details).slice(0, 500), ip: req.ip })
    .catch(() => {});
}

module.exports = audit;

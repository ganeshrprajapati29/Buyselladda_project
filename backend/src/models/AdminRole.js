const mongoose = require('mongoose');

// Permission keys used by the admin API and the admin sidebar
const PERMISSIONS = [
  'dashboard', 'ads', 'users', 'categories', 'locations', 'packages', 'orders', 'banners', 'reports',
  'tickets', 'pages', 'faqs', 'notifications', 'settings', 'payments', 'admins', 'logs', 'keywords',
];

const adminRoleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    permissions: [{ type: String, enum: PERMISSIONS }],
  },
  { timestamps: true }
);

const AdminRole = mongoose.model('AdminRole', adminRoleSchema);
AdminRole.PERMISSIONS = PERMISSIONS;
module.exports = AdminRole;

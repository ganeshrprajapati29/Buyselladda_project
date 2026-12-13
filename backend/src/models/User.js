const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    phone: { type: String, trim: true, unique: true, sparse: true },
    password: { type: String, select: false },
    avatar: { type: String, default: '' },
    about: { type: String, default: '', maxlength: 300 },
    location: {
      city: { type: String, default: '' },
      state: { type: String, default: '' },
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    adminRole: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminRole', default: null }, // null admin = super admin
    accountType: { type: String, enum: ['individual', 'business'], default: 'individual' },
    businessName: { type: String, default: '' },
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lastLoginAt: { type: Date, default: null },
    pushTokens: { type: [{ token: String, platform: { type: String, default: 'android' }, updatedAt: { type: Date, default: Date.now } }], select: false, default: [] },
    isBanned: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    showPhone: { type: Boolean, default: true },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Ad' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    otp: { code: { type: String, select: false }, expires: { type: Date, select: false }, purpose: { type: String, select: false }, attempts: { type: Number, select: false }, sentAt: { type: Date, select: false } },
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (pw) {
  return this.password ? bcrypt.compare(pw, this.password) : Promise.resolve(false);
};

userSchema.methods.toPublic = function () {
  const o = this.toObject();
  delete o.password;
  delete o.otp;
  return o;
};

module.exports = mongoose.model('User', userSchema);

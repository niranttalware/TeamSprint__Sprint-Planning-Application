const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['admin', 'manager', 'developer'];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, required: true },
  /** The lead of the developer's team. Empty for managers and the admin. */
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  active: { type: Boolean, default: true },
  mustChangePassword: { type: Boolean, default: false },
  // Raised whenever old logins must stop working (new password, account switched off).
  tokenVersion: { type: Number, default: 0 },
}, { timestamps: true });

userSchema.statics.hashPassword = (password) => bcrypt.hash(password, 10);

userSchema.methods.toView = function toView() {
  return {
    id: this.id,
    name: this.name,
    email: this.email,
    role: this.role,
    active: this.active,
    mustChangePassword: this.mustChangePassword,
  };
};

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;

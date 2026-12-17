const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['supplier', 'buyer', 'manager', 'admin'],
      default: 'supplier',
    },
    companyName: { type: String, required: true, trim: true },
    location: { type: String, default: 'Metro Industrial Corridor' },
    licenseNumber: { type: String, default: '' },
    phone: { type: String, default: '' },
    verified: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    companyName: this.companyName,
    location: this.location,
    licenseNumber: this.licenseNumber,
    phone: this.phone,
    verified: this.verified,
    active: this.active,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);

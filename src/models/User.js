const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String, required: true },
  password: { type: String, required: true, minlength: 6 },
  avatar: { type: String, default: null },
  isVerified: { type: Boolean, default: false },
  sosPhrase: { type: String, default: null }, // custom voice trigger
  emergencyMessage: { type: String, default: "I need help! This is an emergency." },
  settings: {
    autoEvidenceCollection: { type: Boolean, default: false },
    shareLocationOnSOS: { type: Boolean, default: true },
    notifyNearbyUsers: { type: Boolean, default: true },
    fakeCallEnabled: { type: Boolean, default: true }
  },
  trustedContacts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  lastKnownLocation: {
    lat: Number,
    lng: Number,
    updatedAt: Date
  },
  createdAt: { type: Date, default: Date.now }
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Don't return password in JSON
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);

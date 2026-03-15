const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['harassment', 'suspicious_activity', 'unsafe_zone', 'theft', 'assault', 'other'],
    required: true
  },
  description: { type: String, required: true, maxlength: 500 },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, default: null }
  },
  severity: { type: Number, min: 1, max: 5, default: 3 },  // 1=low 5=critical
  isAnonymous: { type: Boolean, default: false },
  upvotes: { type: Number, default: 0 },                   // community verification
  verified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000)  // 24hr default
  }
});

// Index for geo queries
incidentSchema.index({ 'location.lat': 1, 'location.lng': 1 });
incidentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);

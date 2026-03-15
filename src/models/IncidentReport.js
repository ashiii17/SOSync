const mongoose = require('mongoose');

const incidentReportSchema = new mongoose.Schema({
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false   // can be anonymous
  },
  isAnonymous: { type: Boolean, default: false },

  category: {
    type: String,
    enum: [
      'harassment',
      'suspicious_activity',
      'unsafe_area',
      'poor_lighting',
      'theft',
      'assault',
      'vandalism',
      'other'
    ],
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  title: {
    type: String,
    required: true,
    maxlength: 150
  },
  description: {
    type: String,
    maxlength: 1000
  },

  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: String,
    landmark: String
  },

  // For heatmap weighting
  upvotes: { type: Number, default: 0 },
  verifiedCount: { type: Number, default: 0 },

  images: [String],

  // Time context
  incidentTime: { type: Date, default: Date.now },
  isRecurring: { type: Boolean, default: false },
  recurringPattern: String,   // e.g., "evenings", "weekends"

  status: {
    type: String,
    enum: ['active', 'resolved', 'under_review'],
    default: 'active'
  },

  // AI risk contribution
  aiRiskWeight: { type: Number, default: 1.0 },

  createdAt: { type: Date, default: Date.now },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  }
});

// Geo index for radius queries
incidentReportSchema.index({ 'location.lat': 1, 'location.lng': 1 });
incidentReportSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model('IncidentReport', incidentReportSchema);

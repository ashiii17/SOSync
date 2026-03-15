const mongoose = require('mongoose');

const sosAlertSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  triggerMethod: {
    type: String,
    enum: ['tap', 'voice', 'button_pattern', 'ai_auto', 'shake'],
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'resolved', 'false_alarm'],
    default: 'active'
  },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, default: null }
  },
  riskScore: { type: Number, default: 0 },       // 0-100 from AI service
  notifiedContacts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  notifiedNearbyUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  evidence: {
    audioUrl: { type: String, default: null },
    photoUrl: { type: String, default: null },
    timestamp: Date
  },
  resolvedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SOSAlert', sosAlertSchema);

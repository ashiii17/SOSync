const mongoose = require('mongoose');

const locationTrackSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sessionId: { type: String, required: true },  // unique per tracking session
  path: [{
    lat: Number,
    lng: Number,
    timestamp: { type: Date, default: Date.now },
    speed: Number,       // m/s - used for anomaly detection
    accuracy: Number     // GPS accuracy in meters
  }],
  isActive: { type: Boolean, default: true },
  sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null }
});

module.exports = mongoose.model('LocationTrack', locationTrackSchema);

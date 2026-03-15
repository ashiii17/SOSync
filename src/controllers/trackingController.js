const LocationTrack = require('../models/LocationTrack');
const User = require('../models/User');
const { v4: uuidv4 } = require('crypto');

// POST /api/tracking/start
const startTracking = async (req, res) => {
  try {
    const { sharedWith } = req.body; // array of contact user IDs
    const sessionId = require('crypto').randomUUID();

    const session = await LocationTrack.create({
      user: req.user._id,
      sessionId,
      sharedWith: sharedWith || req.user.trustedContacts,
      path: []
    });

    res.status(201).json({ sessionId, trackingId: session._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/tracking/:sessionId/update
const updateLocation = async (req, res) => {
  try {
    const { lat, lng, speed, accuracy } = req.body;

    const session = await LocationTrack.findOneAndUpdate(
      { sessionId: req.params.sessionId, user: req.user._id, isActive: true },
      {
        $push: { path: { lat, lng, speed, accuracy, timestamp: new Date() } },
      },
      { new: true }
    );

    if (!session) return res.status(404).json({ error: 'No active session found' });

    // Update user's last known location
    await User.findByIdAndUpdate(req.user._id, {
      lastKnownLocation: { lat, lng, updatedAt: new Date() }
    });

    // Broadcast to contacts via socket
    if (req.io) {
      const contactIds = session.sharedWith.map(id => id.toString());
      req.io.to(contactIds).emit('tracking:update', {
        userId: req.user._id,
        name: req.user.name,
        lat, lng, speed,
        timestamp: new Date()
      });
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/tracking/:sessionId/stop
const stopTracking = async (req, res) => {
  try {
    const session = await LocationTrack.findOneAndUpdate(
      { sessionId: req.params.sessionId, user: req.user._id },
      { isActive: false, endedAt: new Date() },
      { new: true }
    );
    if (!session) return res.status(404).json({ error: 'Session not found' });
    res.json({ message: 'Tracking stopped', session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/tracking/contact/:userId  — trusted contact views someone's live location
const getContactLocation = async (req, res) => {
  try {
    const session = await LocationTrack.findOne({
      user: req.params.userId,
      sharedWith: req.user._id,
      isActive: true
    }).sort({ startedAt: -1 });

    if (!session) return res.status(404).json({ error: 'No active session shared with you' });
    res.json({ session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { startTracking, updateLocation, stopTracking, getContactLocation };

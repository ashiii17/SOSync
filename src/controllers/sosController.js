const SOSAlert = require('../models/SOSAlert');
const User = require('../models/User');
const axios = require('axios');

// POST /api/sos/trigger
const triggerSOS = async (req, res) => {
  try {
    const { lat, lng, address, triggerMethod, audioData } = req.body;

    // Ask AI service for risk score (non-blocking fallback if unavailable)
    let riskScore = 50;
    try {
      const aiRes = await axios.post(`${process.env.AI_SERVICE_URL}/analyze`, {
        lat, lng, triggerMethod, audioData
      }, { timeout: 3000 });
      riskScore = aiRes.data.riskScore || 50;
    } catch (_) { /* AI service offline — use default */ }

    const alert = await SOSAlert.create({
      user: req.user._id,
      triggerMethod,
      location: { lat, lng, address },
      riskScore
    });

    // Populate so we can return full user info to socket listeners
    await alert.populate('user', 'name phone');

    // Notify trusted contacts via Socket.io (emitted from route level via req.io)
    const contacts = await User.find({ _id: { $in: req.user.trustedContacts } });
    const contactIds = contacts.map(c => c._id.toString());

    if (req.io) {
      req.io.to(contactIds).emit('sos:alert', {
        alertId: alert._id,
        user: { name: req.user.name, phone: req.user.phone },
        location: alert.location,
        riskScore,
        timestamp: alert.createdAt
      });
    }

    await SOSAlert.findByIdAndUpdate(alert._id, { notifiedContacts: contactIds });

    res.status(201).json({ alert, message: 'SOS triggered successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/sos/:id/resolve
const resolveAlert = async (req, res) => {
  try {
    const { status } = req.body; // 'resolved' or 'false_alarm'
    const alert = await SOSAlert.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status, resolvedAt: new Date() },
      { new: true }
    );
    if (!alert) return res.status(404).json({ error: 'Alert not found' });

    if (req.io) {
      req.io.emit('sos:resolved', { alertId: alert._id, status });
    }

    res.json({ alert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/sos/history
const getHistory = async (req, res) => {
  try {
    const alerts = await SOSAlert.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/sos/active
const getActiveAlerts = async (req, res) => {
  try {
    // Returns active SOS alerts from user's trusted contacts
    const contacts = req.user.trustedContacts;
    const alerts = await SOSAlert.find({
      user: { $in: contacts },
      status: 'active'
    }).populate('user', 'name phone avatar');
    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { triggerSOS, resolveAlert, getHistory, getActiveAlerts };

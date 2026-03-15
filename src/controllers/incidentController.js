const Incident = require('../models/Incident');

// POST /api/incidents
const reportIncident = async (req, res) => {
  try {
    const { type, description, lat, lng, address, severity, isAnonymous } = req.body;
    const incident = await Incident.create({
      reportedBy: req.user._id,
      type, description, severity, isAnonymous,
      location: { lat, lng, address }
    });
    res.status(201).json({ incident });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/incidents/nearby?lat=&lng=&radius=km
const getNearbyIncidents = async (req, res) => {
  try {
    const { lat, lng, radius = 2 } = req.query;
    const R = 6371; // Earth radius in km
    const latDelta = parseFloat(radius) / R * (180 / Math.PI);
    const lngDelta = latDelta / Math.cos(parseFloat(lat) * Math.PI / 180);

    const incidents = await Incident.find({
      'location.lat': { $gte: lat - latDelta, $lte: parseFloat(lat) + latDelta },
      'location.lng': { $gte: parseFloat(lng) - lngDelta, $lte: parseFloat(lng) + lngDelta },
      expiresAt: { $gt: new Date() }
    })
      .sort({ severity: -1, createdAt: -1 })
      .limit(50)
      .populate('reportedBy', 'name');

    res.json({ incidents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/incidents/heatmap?lat=&lng=&radius=
const getHeatmapData = async (req, res) => {
  try {
    const { lat, lng, radius = 5 } = req.query;
    const latDelta = parseFloat(radius) / 6371 * (180 / Math.PI);
    const lngDelta = latDelta / Math.cos(parseFloat(lat) * Math.PI / 180);

    const incidents = await Incident.find({
      'location.lat': { $gte: parseFloat(lat) - latDelta, $lte: parseFloat(lat) + latDelta },
      'location.lng': { $gte: parseFloat(lng) - lngDelta, $lte: parseFloat(lng) + lngDelta },
    }).select('location severity createdAt');

    // Format for heatmap: [{ lat, lng, weight }]
    const heatmapPoints = incidents.map(i => ({
      lat: i.location.lat,
      lng: i.location.lng,
      weight: i.severity / 5  // normalized 0-1
    }));

    res.json({ heatmapPoints });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/incidents/:id/upvote
const upvoteIncident = async (req, res) => {
  try {
    const incident = await Incident.findByIdAndUpdate(
      req.params.id,
      { $inc: { upvotes: 1 } },
      { new: true }
    );
    if (!incident) return res.status(404).json({ error: 'Incident not found' });
    res.json({ incident });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { reportIncident, getNearbyIncidents, getHeatmapData, upvoteIncident };

const router = require('express').Router();
const { reportIncident, getNearbyIncidents, getHeatmapData, upvoteIncident } = require('../controllers/incidentController');
const { protect } = require('../middleware/auth');

router.post('/', protect, reportIncident);
router.get('/nearby', protect, getNearbyIncidents);
router.get('/heatmap', protect, getHeatmapData);
router.post('/:id/upvote', protect, upvoteIncident);

module.exports = router;

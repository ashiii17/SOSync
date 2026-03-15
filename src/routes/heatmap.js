const router = require('express').Router();
const { getHeatmapData } = require('../controllers/incidentController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getHeatmapData);

module.exports = router;

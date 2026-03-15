const router = require('express').Router();
const { startTracking, updateLocation, stopTracking, getContactLocation } = require('../controllers/trackingController');
const { protect } = require('../middleware/auth');

router.use((req, res, next) => { req.io = require('../server').io; next(); });

router.post('/start', protect, startTracking);
router.post('/:sessionId/update', protect, updateLocation);
router.put('/:sessionId/stop', protect, stopTracking);
router.get('/contact/:userId', protect, getContactLocation);

module.exports = router;

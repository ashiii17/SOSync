const router = require('express').Router();
const { triggerSOS, resolveAlert, getHistory, getActiveAlerts } = require('../controllers/sosController');
const { protect } = require('../middleware/auth');

// Inject io into req for all SOS routes
router.use((req, res, next) => {
  req.io = require('../server').io;
  next();
});

router.post('/trigger', protect, triggerSOS);
router.put('/:id/resolve', protect, resolveAlert);
router.get('/history', protect, getHistory);
router.get('/active', protect, getActiveAlerts);

module.exports = router;

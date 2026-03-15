const express = require('express');
const router = express.Router();

const authCtrl = require('../controllers/authController');
const sosCtrl = require('../controllers/sosController');
const incidentCtrl = require('../controllers/incidentController');
const contactCtrl = require('../controllers/contactController');
const { protect, optionalAuth } = require('../middleware/auth');

// ─── AUTH ───────────────────────────────────────────────
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', protect, authCtrl.getMe);
router.put('/auth/update-profile', protect, authCtrl.updateProfile);
router.put('/auth/change-password', protect, authCtrl.changePassword);
router.post('/auth/forgot-password', authCtrl.forgotPassword);

// ─── SOS ────────────────────────────────────────────────
router.post('/sos/trigger', protect, sosCtrl.triggerSOS);
router.put('/sos/:id/update-location', protect, sosCtrl.updateSOSLocation);
router.put('/sos/:id/resolve', protect, sosCtrl.resolveAlert);
router.get('/sos/active', protect, sosCtrl.getActiveAlert);
router.get('/sos/history', protect, sosCtrl.getAlertHistory);
router.get('/sos/track/:token', sosCtrl.getTrackByToken);   // Public
router.post('/sos/ai-check', protect, sosCtrl.aiRiskCheck);

// ─── INCIDENTS / HEATMAP ────────────────────────────────
router.post('/incidents', optionalAuth, incidentCtrl.createReport);
router.get('/incidents', incidentCtrl.getReports);
router.get('/incidents/heatmap', incidentCtrl.getHeatmapData);
router.get('/incidents/risk-score', incidentCtrl.getLocationRiskScore);
router.post('/incidents/:id/upvote', optionalAuth, incidentCtrl.upvoteReport);

// ─── TRUSTED CONTACTS ───────────────────────────────────
router.get('/contacts', protect, contactCtrl.getContacts);
router.post('/contacts', protect, contactCtrl.addContact);
router.put('/contacts/:contactId', protect, contactCtrl.updateContact);
router.delete('/contacts/:contactId', protect, contactCtrl.deleteContact);
router.post('/contacts/voice-trigger', protect, contactCtrl.addVoiceTrigger);
router.delete('/contacts/voice-trigger/:triggerId', protect, contactCtrl.deleteVoiceTrigger);

// ─── HEALTH ─────────────────────────────────────────────
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SOS Safety API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

module.exports = router;

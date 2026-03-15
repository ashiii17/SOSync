const router = require('express').Router();
const { body } = require('express-validator');
const { register, login, getMe, updateSettings } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', [
  body('name').notEmpty().trim(),
  body('email').isEmail(),
  body('phone').notEmpty(),
  body('password').isLength({ min: 6 })
], register);

router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/settings', protect, updateSettings);

module.exports = router;

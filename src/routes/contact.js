const router = require('express').Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// GET /api/contacts — list trusted contacts
router.get('/', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('trustedContacts', 'name email phone avatar');
    res.json({ contacts: user.trustedContacts });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/contacts/add — add by email
router.post('/add', protect, async (req, res) => {
  try {
    const { email } = req.body;
    const contact = await User.findOne({ email });
    if (!contact) return res.status(404).json({ error: 'User not found' });
    if (contact._id.equals(req.user._id)) return res.status(400).json({ error: 'Cannot add yourself' });

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { trustedContacts: contact._id }
    });
    res.json({ contact, message: 'Trusted contact added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/contacts/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { trustedContacts: req.params.id }
    });
    res.json({ message: 'Contact removed' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;

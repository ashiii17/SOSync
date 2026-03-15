const User = require('../models/User');

// GET /api/contacts
exports.getContacts = async (req, res) => {
  res.json({ success: true, contacts: req.user.trustedContacts });
};

// POST /api/contacts
exports.addContact = async (req, res, next) => {
  try {
    const { name, phone, email, relationship, notifyBySms, notifyByEmail } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ success: false, error: 'Name and phone are required.' });
    }

    if (req.user.trustedContacts.length >= 10) {
      return res.status(400).json({ success: false, error: 'Maximum 10 trusted contacts allowed.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $push: {
          trustedContacts: { name, phone, email, relationship, notifyBySms, notifyByEmail }
        }
      },
      { new: true }
    );

    res.status(201).json({ success: true, contacts: user.trustedContacts });
  } catch (err) {
    next(err);
  }
};

// PUT /api/contacts/:contactId
exports.updateContact = async (req, res, next) => {
  try {
    const { name, phone, email, relationship, notifyBySms, notifyByEmail } = req.body;

    const user = await User.findOneAndUpdate(
      { _id: req.user._id, 'trustedContacts._id': req.params.contactId },
      {
        $set: {
          'trustedContacts.$.name': name,
          'trustedContacts.$.phone': phone,
          'trustedContacts.$.email': email,
          'trustedContacts.$.relationship': relationship,
          'trustedContacts.$.notifyBySms': notifyBySms,
          'trustedContacts.$.notifyByEmail': notifyByEmail
        }
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, error: 'Contact not found.' });
    }

    res.json({ success: true, contacts: user.trustedContacts });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/contacts/:contactId
exports.deleteContact = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { trustedContacts: { _id: req.params.contactId } } },
      { new: true }
    );

    res.json({ success: true, contacts: user.trustedContacts });
  } catch (err) {
    next(err);
  }
};

// POST /api/contacts/voice-trigger
exports.addVoiceTrigger = async (req, res, next) => {
  try {
    const { phrase, action } = req.body;

    if (!phrase) {
      return res.status(400).json({ success: false, error: 'Phrase is required.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $push: { voiceTriggers: { phrase, action } } },
      { new: true }
    );

    res.status(201).json({ success: true, voiceTriggers: user.voiceTriggers });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/contacts/voice-trigger/:triggerId
exports.deleteVoiceTrigger = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { voiceTriggers: { _id: req.params.triggerId } } },
      { new: true }
    );
    res.json({ success: true, voiceTriggers: user.voiceTriggers });
  } catch (err) {
    next(err);
  }
};

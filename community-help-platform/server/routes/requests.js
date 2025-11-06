const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Request = require('../models/Request');

// Create request
router.post('/', auth, async (req, res) => {
  try {
    const { skill, providerUsername } = req.body;
    
    const request = new Request({
      skill,
      requesterUsername: req.user.username,
      providerUsername,
      status: 'pending'
    });
    
    await request.save();
    res.status(201).json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get requests
router.get('/', auth, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.type === 'provider') {
      query.providerUsername = req.user.username;
    } else {
      query.requesterUsername = req.user.username;
    }
    
    const requests = await Request.find(query);
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update request
router.put('/:id', auth, async (req, res) => {
  try {
    const { status } = req.body;
    
    const request = await Request.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
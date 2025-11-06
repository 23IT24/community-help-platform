const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Rating = require('../models/Rating');

// Get providers (with search)
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let query = { type: 'provider' };
    
    if (search) {
      query.skills = { $regex: search, $options: 'i' };
    }
    
    const providers = await User.find(query).select('-password');
    
    // Calculate average rating for each provider
    for (let provider of providers) {
      const ratings = await Rating.find({ providerUsername: provider.username });
      if (ratings.length > 0) {
        const avgRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
        provider.rating = avgRating.toFixed(1);
      }
    }
    
    res.json(providers);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { availability, rate } = req.body;
    
    const user = await User.findOneAndUpdate(
      { username: req.user.username },
      { availability, rate },
      { new: true }
    ).select('-password');
    
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
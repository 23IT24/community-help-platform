const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Rating = require('../models/Rating');
const User = require('../models/User');

// Create rating
router.post('/', auth, async (req, res) => {
  try {
    const { providerUsername, requestId, rating, comment } = req.body;
    
    const newRating = new Rating({
      providerUsername,
      requesterUsername: req.user.username,
      requestId,
      rating,
      comment
    });
    
    await newRating.save();
    
    // Update provider's average rating
    const ratings = await Rating.find({ providerUsername });
    const avgRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
    
    await User.findOneAndUpdate(
      { username: providerUsername },
      { rating: avgRating }
    );
    
    res.status(201).json(newRating);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get ratings for a provider
router.get('/:username', async (req, res) => {
  try {
    const ratings = await Rating.find({ providerUsername: req.params.username });
    res.json(ratings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
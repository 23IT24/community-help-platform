const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
  providerUsername: {
    type: String,
    required: true
  },
  requesterUsername: {
    type: String,
    required: true
  },
  requestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Request'
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: String
}, { timestamps: true });

module.exports = mongoose.model('Rating', ratingSchema);
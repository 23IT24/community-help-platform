const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
  skill: {
    type: String,
    required: true
  },
  requesterUsername: {
    type: String,
    required: true
  },
  providerUsername: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending'
  }
}, { timestamps: true });

module.exports = mongoose.model('Request', requestSchema);
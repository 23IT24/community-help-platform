const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Chat = require('../models/Chat');

// Get messages for a request
router.get('/:requestId', auth, async (req, res) => {
  try {
    let chat = await Chat.findOne({ requestId: req.params.requestId });
    
    if (!chat) {
      chat = { messages: [] };
    }
    
    res.json(chat);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Send message
router.post('/message', auth, async (req, res) => {
  try {
    const { requestId, message } = req.body;
    
    let chat = await Chat.findOne({ requestId });
    
    if (!chat) {
      chat = new Chat({ requestId, messages: [] });
    }
    
    chat.messages.push({
      sender: req.user.username,
      text: message,
      timestamp: new Date()
    });
    
    await chat.save();
    res.json(chat);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
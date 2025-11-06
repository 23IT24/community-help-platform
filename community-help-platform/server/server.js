const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const requestRoutes = require('./routes/requests');
const chatRoutes = require('./routes/chats');
const ratingRoutes = require('./routes/ratings');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/providers', userRoutes);

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('Connected to MongoDB');
  // Seed initial data if database is empty
  seedDatabase();
})
.catch(err => console.error('MongoDB connection error:', err));

// Seed function
async function seedDatabase() {
  const User = require('./models/User');
  const count = await User.countDocuments();
  
  if (count === 0) {
    const bcrypt = require('bcryptjs');
    const users = [
      {
        username: 'john_handyman',
        email: 'john123@gmail.com',
        password: await bcrypt.hash('123456', 10),
        location: 'New York',
        skills: ['plumbing', 'carpentry', 'electrical'],
        type: 'provider',
        availability: ['Monday', 'Wednesday', 'Friday'],
        rate: 25,
        rating: 4.5
      },
      {
        username: 'sarah_tutor',
        email: 'sarah4@gmail.com',
        password: await bcrypt.hash('123456', 10),
        location: 'Boston',
        skills: ['math', 'science', 'programming'],
        type: 'provider',
        availability: ['Tuesday', 'Thursday', 'Saturday'],
        rate: 30,
        rating: 4.8
      },
      {
        username: 'mike_caregiver',
        email: 'mike5@gmail.com',
        password: await bcrypt.hash('123456', 10),
        location: 'Chicago',
        skills: ['elderly care', 'companionship', 'meal prep'],
        type: 'provider',
        availability: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        rate: 20,
        rating: 4.7
      },
      {
        username: 'test_requester',
        email: 'test1@gmail.com',
        password: await bcrypt.hash('123456', 10),
        location: 'Seattle',
        type: 'requester'
      }
    ];
    
    await User.insertMany(users);
    console.log('Database seeded with initial data');
  }
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
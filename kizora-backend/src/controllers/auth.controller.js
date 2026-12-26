// Mock / Local auth controller (MongoDB removed)
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret_placeholder';

exports.register = async (req, res) => {
  try {
    const { username, email } = req.body;

    const mockUser = {
      id: 'user_guest_' + Date.now(),
      username: username || 'GuestUser',
      email: email || 'guest@kizora.app',
      profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200',
      preferences: { autoPlayNext: true, preferredQuality: '1080p' }
    };

    const token = jwt.sign({ id: mockUser.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: mockUser
    });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email } = req.body;

    const mockUser = {
      id: 'user_guest_1',
      username: 'KizoraWatcher',
      email: email || 'user@kizora.app',
      profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200',
      preferences: { autoPlayNext: true, preferredQuality: '1080p' }
    };

    const token = jwt.sign({ id: mockUser.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(200).json({
      token,
      user: mockUser
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

exports.getMe = async (req, res) => {
  res.status(200).json({
    id: 'user_guest_1',
    username: 'KizoraWatcher',
    email: 'user@kizora.app',
    profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200',
    preferences: { autoPlayNext: true, preferredQuality: '1080p' }
  });
};
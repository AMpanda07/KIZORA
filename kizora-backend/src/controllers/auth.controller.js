const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Review = require('../models/Review');
const UserList = require('../models/UserList');
const { isDBConnected } = require('../config/db');
const { getJwtSecret } = require('../middleware/auth');

const signToken = (user) =>
  jwt.sign(
    {
      id: String(user._id),
      username: user.username,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

const sanitizeUser = (user) => ({
  id: String(user._id),
  username: user.username,
  email: user.email,
  displayName: user.displayName || user.username,
  avatar: user.avatar || '',
  bio: user.bio || '',
  preferences: user.preferences || { theme: 'dark', timezone: 'Asia/Kolkata', hideSpoilers: true },
  createdAt: user.createdAt,
});

exports.register = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable. Configure MONGODB_URI.' });
    }

    const { username, email, password, displayName } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'Username, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const cleanUsername = String(username).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    const existing = await User.findOne({
      $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Username or email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword,
      displayName: displayName ? String(displayName).trim() : cleanUsername,
    });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('[AUTH] Register error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
};

exports.login = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable. Configure MONGODB_URI.' });
    }

    const { email, username, password } = req.body;
    const identifier = (email || username || '').trim().toLowerCase();
    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Email/username and password are required.' });
    }

    const user = await User.findOne({
      $or: [{ email: identifier }, { username: (email || username || '').trim() }],
    }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const matches = await bcrypt.compare(String(password), user.password);
    if (!matches) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const token = signToken(user);
    return res.status(200).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('[AUTH] Login error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

exports.getMe = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable. Configure MONGODB_URI.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const [reviewCount, listCount] = await Promise.all([
      Review.countDocuments({ user: user._id }),
      UserList.countDocuments({ user: user._id }),
    ]);

    return res.status(200).json({
      success: true,
      user: {
        ...sanitizeUser(user),
        stats: { reviewCount, listCount },
      },
    });
  } catch (error) {
    console.error('[AUTH] getMe error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error fetching profile.' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable. Configure MONGODB_URI.' });
    }

    const { displayName, bio, avatar, preferences } = req.body;
    const updates = {};
    if (displayName !== undefined) updates.displayName = String(displayName).trim().slice(0, 60);
    if (bio !== undefined) updates.bio = String(bio).trim().slice(0, 300);
    if (avatar !== undefined) updates.avatar = String(avatar).trim();
    if (preferences && typeof preferences === 'object') {
      if (preferences.theme === 'dark' || preferences.theme === 'light') {
        updates['preferences.theme'] = preferences.theme;
      }
      if (typeof preferences.timezone === 'string' && preferences.timezone.trim()) {
        updates['preferences.timezone'] = preferences.timezone.trim();
      }
      if (typeof preferences.hideSpoilers === 'boolean') {
        updates['preferences.hideSpoilers'] = preferences.hideSpoilers;
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('[AUTH] updateProfile error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error updating profile.' });
  }
};

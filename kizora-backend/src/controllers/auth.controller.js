const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Review = require('../models/Review');
const UserList = require('../models/UserList');
const { isDBConnected } = require('../config/db');
const { getJwtSecret } = require('../middleware/auth');
const { loadState, saveState, newId } = require('../utils/fallbackStore');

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
  favoriteGenres: Array.isArray(user.favoriteGenres) ? user.favoriteGenres : [],
  preferredLanguage: user.preferredLanguage || 'English',
  profileCompleted: Boolean(user.profileCompleted),
  preferences: user.preferences || { theme: 'dark', timezone: 'Asia/Kolkata', hideSpoilers: true },
  createdAt: user.createdAt,
});

const sanitizePublicUser = (user) => ({
  id: String(user._id),
  username: user.username,
  displayName: user.displayName || user.username,
  avatar: user.avatar || '',
  bio: user.bio || '',
  favoriteGenres: Array.isArray(user.favoriteGenres) ? user.favoriteGenres : [],
  preferredLanguage: user.preferredLanguage || 'English',
  createdAt: user.createdAt,
});

const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,32}$/;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const validateAvatarValue = (avatar) => {
  if (avatar === '') return { valid: true, value: '' };
  const str = String(avatar).trim();
  if (/^https?:\/\//i.test(str)) return { valid: true, value: str };
  const match = str.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    return { valid: false, message: 'Avatar must be a JPG, JPEG, PNG, or WebP image.' };
  }
  const byteLength = Buffer.byteLength(match[2], 'base64');
  if (byteLength > MAX_AVATAR_BYTES) {
    return { valid: false, message: 'Avatar image must be 2 MB or smaller.' };
  }
  return { valid: true, value: str };
};

exports.register = async (req, res) => {
  try {
    const { username, email, password, displayName } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'Username, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const cleanUsername = String(username).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    if (!isDBConnected()) {
      const store = loadState();
      const existing = store.users.find(
        (u) => u.email === cleanEmail || u.username.toLowerCase() === cleanUsername.toLowerCase()
      );
      if (existing) {
        return res.status(409).json({ success: false, message: 'Username or email is already registered.' });
      }
      const hashedPassword = await bcrypt.hash(String(password), 10);
      const user = {
        _id: newId(),
        username: cleanUsername,
        email: cleanEmail,
        password: hashedPassword,
        displayName: displayName ? String(displayName).trim() : cleanUsername,
        avatar: '',
        bio: '',
        preferences: { theme: 'dark', timezone: 'Asia/Kolkata', hideSpoilers: true },
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
      saveState();
      return res.status(201).json({ success: true, token: signToken(user), user: sanitizeUser(user) });
    }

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
    const { email, username, password } = req.body;
    const identifier = (email || username || '').trim().toLowerCase();
    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Email/username and password are required.' });
    }

    if (!isDBConnected()) {
      const store = loadState();
      const user = store.users.find(
        (u) => u.email === identifier || u.username.toLowerCase() === identifier
      );
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }
      const matches = await bcrypt.compare(String(password), user.password);
      if (!matches) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }
      return res.status(200).json({ success: true, token: signToken(user), user: sanitizeUser(user) });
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
      const store = loadState();
      const user = store.users.find((u) => String(u._id) === String(req.user.id));
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      const reviewCount = store.reviews.filter((r) => String(r.user) === String(user._id)).length;
      const listCount = store.userLists.filter((l) => String(l.user) === String(user._id)).length;
      return res.status(200).json({
        success: true,
        user: { ...sanitizeUser(user), stats: { reviewCount, listCount } },
      });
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
    const {
      username,
      displayName,
      bio,
      avatar,
      favoriteGenres,
      preferredLanguage,
      profileCompleted,
      preferences,
    } = req.body;

    let cleanAvatar;
    if (avatar !== undefined) {
      const checked = validateAvatarValue(avatar);
      if (!checked.valid) {
        return res.status(400).json({ success: false, message: checked.message });
      }
      cleanAvatar = checked.value;
    }

    let cleanUsername;
    if (username !== undefined) {
      cleanUsername = String(username).trim();
      if (!USERNAME_REGEX.test(cleanUsername)) {
        return res.status(400).json({
          success: false,
          message: 'Username must be 3–32 characters using letters, numbers, _, ., or -.',
        });
      }
    }

    const cleanGenres = Array.isArray(favoriteGenres)
      ? favoriteGenres.map((g) => String(g).trim()).filter(Boolean).slice(0, 12)
      : undefined;

    if (!isDBConnected()) {
      const store = loadState();
      const user = store.users.find((u) => String(u._id) === String(req.user.id));
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      if (cleanUsername !== undefined && cleanUsername.toLowerCase() !== user.username.toLowerCase()) {
        const taken = store.users.some(
          (u) => String(u._id) !== String(req.user.id) && u.username.toLowerCase() === cleanUsername.toLowerCase()
        );
        if (taken) {
          return res.status(409).json({ success: false, message: 'Username is already taken.' });
        }
        user.username = cleanUsername;
      }
      if (displayName !== undefined) user.displayName = String(displayName).trim().slice(0, 60);
      if (bio !== undefined) user.bio = String(bio).trim().slice(0, 300);
      if (cleanAvatar !== undefined) user.avatar = cleanAvatar;
      if (cleanGenres !== undefined) user.favoriteGenres = cleanGenres;
      if (preferredLanguage !== undefined) user.preferredLanguage = String(preferredLanguage).trim().slice(0, 40) || 'English';
      if (profileCompleted !== undefined) user.profileCompleted = Boolean(profileCompleted);
      if (preferences && typeof preferences === 'object') {
        user.preferences = user.preferences || { theme: 'dark', timezone: 'Asia/Kolkata', hideSpoilers: true };
        if (preferences.theme === 'dark' || preferences.theme === 'light') user.preferences.theme = preferences.theme;
        if (typeof preferences.timezone === 'string' && preferences.timezone.trim()) user.preferences.timezone = preferences.timezone.trim();
        if (typeof preferences.hideSpoilers === 'boolean') user.preferences.hideSpoilers = preferences.hideSpoilers;
      }
      saveState();
      return res.status(200).json({ success: true, user: sanitizeUser(user) });
    }

    const updates = {};
    if (cleanUsername !== undefined) {
      const existing = await User.findOne({
        username: cleanUsername,
        _id: { $ne: req.user.id },
      }).lean();
      if (existing) {
        return res.status(409).json({ success: false, message: 'Username is already taken.' });
      }
      updates.username = cleanUsername;
    }
    if (displayName !== undefined) updates.displayName = String(displayName).trim().slice(0, 60);
    if (bio !== undefined) updates.bio = String(bio).trim().slice(0, 300);
    if (cleanAvatar !== undefined) updates.avatar = cleanAvatar;
    if (cleanGenres !== undefined) updates.favoriteGenres = cleanGenres;
    if (preferredLanguage !== undefined) updates.preferredLanguage = String(preferredLanguage).trim().slice(0, 40) || 'English';
    if (profileCompleted !== undefined) updates.profileCompleted = Boolean(profileCompleted);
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

exports.checkUsername = async (req, res) => {
  try {
    const raw = String(req.query.username || '').trim();
    if (!USERNAME_REGEX.test(raw)) {
      return res.status(200).json({
        success: true,
        available: false,
        valid: false,
        message: 'Username must be 3–32 characters (letters, numbers, _, ., -).',
      });
    }
    const excludeId = req.query.excludeUserId ? String(req.query.excludeUserId) : null;
    let taken = false;
    if (!isDBConnected()) {
      const store = loadState();
      taken = store.users.some(
        (u) => u.username.toLowerCase() === raw.toLowerCase() && (!excludeId || String(u._id) !== excludeId)
      );
    } else {
      const query = { username: raw };
      if (excludeId) query._id = { $ne: excludeId };
      taken = Boolean(await User.findOne(query).select('_id').lean());
    }
    return res.status(200).json({
      success: true,
      available: !taken,
      valid: true,
      message: taken ? 'Username is already taken.' : 'Username is available.',
    });
  } catch (error) {
    console.error('[AUTH] checkUsername error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to verify username.' });
  }
};

exports.getPublicProfile = async (req, res) => {
  try {
    const handle = String(req.params.username || '').trim();
    if (!handle) {
      return res.status(400).json({ success: false, message: 'Username is required.' });
    }

    if (!isDBConnected()) {
      const store = loadState();
      const user = store.users.find(
        (u) => u.username.toLowerCase() === handle.toLowerCase() || String(u._id) === handle
      );
      if (!user) {
        return res.status(404).json({ success: false, message: 'Profile not found.' });
      }
      const reviews = store.reviews
        .filter((r) => String(r.user) === String(user._id))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const watchlist = store.userLists
        .filter((l) => String(l.user) === String(user._id))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      const avgRating = reviews.length
        ? Number((reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1))
        : null;
      return res.status(200).json({
        success: true,
        profile: {
          ...sanitizePublicUser(user),
          stats: { reviewCount: reviews.length, averageRating: avgRating, listCount: watchlist.length },
        },
        reviews,
        watchlist,
      });
    }

    const user = await User.findOne({ username: handle }).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'Profile not found.' });
    }

    const [reviews, watchlist] = await Promise.all([
      Review.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean(),
      UserList.find({ user: user._id }).sort({ updatedAt: -1 }).limit(50).lean(),
    ]);
    const avgRating = reviews.length
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1))
      : null;

    return res.status(200).json({
      success: true,
      profile: {
        ...sanitizePublicUser(user),
        stats: { reviewCount: reviews.length, averageRating: avgRating, listCount: watchlist.length },
      },
      reviews,
      watchlist,
    });
  } catch (error) {
    console.error('[AUTH] getPublicProfile error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error fetching profile.' });
  }
};

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    favoriteGenres: {
      type: [String],
      default: [],
    },
    preferredLanguage: {
      type: String,
      trim: true,
      default: 'English',
    },
    profileCompleted: {
      type: Boolean,
      default: false,
    },
    preferences: {
      theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
      timezone: { type: String, default: 'Asia/Kolkata' },
      hideSpoilers: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('User', userSchema);

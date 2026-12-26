const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorAvatar: {
      type: String,
      default: '',
    },
    mediaId: {
      type: String,
      required: true,
      trim: true,
    },
    mediaType: {
      type: String,
      enum: ['anime', 'movie'],
      required: true,
    },
    mediaTitle: {
      type: String,
      required: true,
      trim: true,
    },
    mediaPoster: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      required: true,
      min: 0.5,
      max: 10,
      validate: {
        validator: (v) => Number.isFinite(v) && Math.round(v * 2) === v * 2,
        message: 'Rating must be between 0.5 and 10 in 0.5 increments',
      },
    },
    headline: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '',
    },
    content: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    containsSpoilers: {
      type: Boolean,
      default: false,
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    helpfulCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    edited: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Prevent duplicate reviews by the same user for the same title
reviewSchema.index({ user: 1, mediaId: 1, mediaType: 1 }, { unique: true });
reviewSchema.index({ mediaId: 1, mediaType: 1, createdAt: -1 });
reviewSchema.index({ mediaType: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);

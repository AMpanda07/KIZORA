const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema(
  {
    mediaId: {
      type: String,
      required: true,
      index: true
    },
    mediaType: {
      type: String,
      enum: ['anime', 'movie'],
      default: 'anime',
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    // Rating: 0.5 to 10 scale, allowing half-stars
    // Store as number * 2 so 5.5 = 11, 5 = 10, etc.
    rating: {
      type: Number,
      min: 0.5,
      max: 10,
      required: true
    },
    // Normalized rating for display (rating * 2 for half-star support)
    ratingNormalized: {
      type: Number,
      min: 1,
      max: 20,
      default: 10
    },
    review: {
      type: String,
      trim: true,
      maxlength: 2000
    },
    // Spoiler designation
    containsSpoilers: {
      type: Boolean,
      default: false
    },
    // Author info
    author: {
      type: String,
      required: true
    },
    // Community interactions
    likes: {
      type: Number,
      default: 0
    },
    helpfulVotes: {
      type: Number,
      default: 0
    },
    // Track who liked (prevent self-voting, duplicate votes)
    likedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    // Report tracking
    reportCount: {
      type: Number,
      default: 0
    },
    reportedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    // Timestamps
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Compound index for efficient queries by media
ReviewSchema.index({ mediaId: 1, mediaType: 1, createdAt: -1 });

// Index for like tracking
ReviewSchema.index({ likedBy: 1 });

// Virtual for half-star display
ReviewSchema.virtual('displayRating').get(function() {
  // Return rating divided by 2 for 0.5 star increments
  return this.rating / 2;
});

// Method to like a review (add like, track voter)
ReviewSchema.methods.like = function(userId) {
  // Prevent self-voting
  if (this.likedBy.some(id => id.equals(userId))) {
    return this; // Already liked
  }

  this.likes += 1;
  this.likedBy.push(userId);
  this.updatedAt = Date.now();
  return this;
};

// Method to unlike a review
ReviewSchema.methods.unlike = function(userId) {
  // Remove like
  this.likes = Math.max(0, this.likes - 1);
  this.likedBy = this.likedBy.filter(id => !id.equals(userId));
  this.updatedAt = Date.now();
  return this;
};

// Method to report a review
ReviewSchema.methods.report = function(userId) {
  // Prevent duplicate reports
  if (!this.reportedBy.some(id => id.equals(userId))) {
    this.reportCount += 1;
    this.reportedBy.push(userId);
  }
  return this;
};

// Method to update review content
ReviewSchema.methods.updateContent = function({ review, rating }) {
  if (review) this.review = review;
  if (rating && rating >= 0.5 && rating <= 10) this.rating = rating;
  this.updatedAt = Date.now();
  return this;
};

module.exports = mongoose.model('Review', ReviewSchema);
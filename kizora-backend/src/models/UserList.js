const mongoose = require('mongoose');

const userListSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
    title: {
      type: String,
      required: true,
      trim: true,
    },
    poster: {
      type: String,
      default: '',
    },
    year: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Planning', 'Watching', 'Completed', 'On Hold', 'Dropped', 'Watched'],
      default: 'Planning',
    },
    personalRating: {
      type: Number,
      min: 0.5,
      max: 10,
      default: null,
    },
    episodesWatched: {
      type: Number,
      min: 0,
      default: 0,
    },
    totalEpisodes: {
      type: Number,
      min: 0,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

// Prevent duplicate list entries for the same user and title
userListSchema.index({ user: 1, mediaId: 1, mediaType: 1 }, { unique: true });
userListSchema.index({ user: 1, mediaType: 1, status: 1 });

module.exports = mongoose.model('UserList', userListSchema);

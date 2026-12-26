const mongoose = require('mongoose');

const watchHistorySchema = new mongoose.Schema(
  {
    animeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Anime',
      required: false
    },
    mediaId: {
      type: String,
      required: false
    },
    mediaType: {
      type: String,
      enum: ['anime', 'movie'],
      default: 'anime'
    },
    progressSeconds: {
      type: Number,
      default: 0
    },
    isCompleted: {
      type: Boolean,
      default: false
    },
    completedAt: {
      type: Date
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true
    },
    password: {
      type: String,
      required: [true, 'Password is required']
    },
    profilePhoto: {
      type: String,
      default: ''
    },
    preferences: {
      mediaSource: { type: String, default: 'consumet' },
      adultContent: { type: Boolean, default: false },
      subtitles: { type: String, default: 'sub' },
      timezone: { type: String, default: 'Asia/Kolkata' },
      theme: { type: String, enum: ['dark', 'light'], default: 'dark' }
    },
    // Anime watchlist - status tracking
    animeWatchlist: [
      {
        mediaId: {
          type: String,
          required: true
        },
        title: {
          type: String,
          required: true
        },
        coverArt: {
          type: String,
          default: ''
        },
        status: {
          type: String,
          enum: ['Planning', 'Watching', 'Completed', 'On Hold', 'Dropped'],
          default: 'Planning'
        },
        personalRating: {
          type: Number,
          min: 1,
          max: 10,
          default: null
        },
        episodesWatched: {
          type: Number,
          default: 0
        },
        totalEpisodes: {
          type: Number,
          default: 0
        },
        addedAt: {
          type: Date,
          default: Date.now
        },
        updatedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    // Movie watchlist - status tracking
    movieWatchlist: [
      {
        mediaId: {
          type: String,
          required: true
        },
        title: {
          type: String,
          required: true
        },
        coverArt: {
          type: String,
          default: ''
        },
        status: {
          type: String,
          enum: ['Planning', 'Watched'],
          default: 'Planning'
        },
        personalRating: {
          type: Number,
          min: 1,
          max: 10,
          default: null
        },
        watchedAt: {
          type: Date
        },
        addedAt: {
          type: Date,
          default: Date.now
        },
        updatedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    // Reviews written by this user
    writtenReviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Review'
      }
    ],
    // Reviews this user has liked
    likedReviewIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Review'
      }
    ],
    // basic profile stats
    statistics: {
      totalAnimeWatched: {
        type: Number,
        default: 0
      },
      totalMoviesWatched: {
        type: Number,
        default: 0
      },
      totalReviews: {
        type: Number,
        default: 0
      },
      averageRating: {
        type: Number,
        min: 1,
        max: 10,
        default: 0
      }
    }
  },
  {
    timestamps: true
  }
);

// Indexes for frequently queried fields
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });
userSchema.index({ 'statistics.totalAnimeWatched': -1 });
userSchema.index({ 'statistics.totalMoviesWatched': -1 });

// Method to add anime to watchlist with status
userSchema.methods.addAnimeToWatchlist = function(animeData) {
  // Check for duplicate
  const exists = this.animeWatchlist.find(
    item => item.mediaId === animeData.mediaId
  );

  if (exists) {
    // Update existing entry
    exists.status = animeData.status || exists.status;
    exists.personalRating = animeData.personalRating !== undefined
      ? animeData.personalRating
      : exists.personalRating;
    exists.episodesWatched = animeData.episodesWatched !== undefined
      ? animeData.episodesWatched
      : exists.episodesWatched;
    exists.updatedAt = Date.now();
  } else {
    // Add new entry
    this.animeWatchlist.push({
      mediaId: animeData.mediaId,
      title: animeData.title,
      coverArt: animeData.coverArt || '',
      status: animeData.status || 'Planning',
      personalRating: animeData.personalRating,
      episodesWatched: animeData.episodesWatched || 0,
      totalEpisodes: animeData.totalEpisodes || 0,
      addedAt: Date.now(),
      updatedAt: Date.now()
    });
  }

  return this;
};

// Method to remove anime from watchlist
userSchema.methods.removeAnimeFromWatchlist = function(mediaId) {
  this.animeWatchlist = this.animeWatchlist.filter(
    item => item.mediaId !== mediaId
  );
  return this.save();
};

// Method to add movie to watchlist
userSchema.methods.addMovieToWatchlist = function(movieData) {
  // Check for duplicate
  const exists = this.movieWatchlist.find(
    item => item.mediaId === movieData.mediaId
  );

  if (exists) {
    // Update existing entry
    exists.status = movieData.status || exists.status;
    exists.personalRating = movieData.personalRating !== undefined
      ? movieData.personalRating
      : exists.personalRating;
    exists.watchedAt = movieData.watchedAt || exists.watchedAt;
    exists.updatedAt = Date.now();
  } else {
    // Add new entry
    this.movieWatchlist.push({
      mediaId: movieData.mediaId,
      title: movieData.title,
      coverArt: movieData.coverArt || '',
      status: movieData.status || 'Planning',
      personalRating: movieData.personalRating,
      watchedAt: movieData.watchedAt,
      addedAt: Date.now(),
      updatedAt: Date.now()
    });
  }

  return this;
};

// Method to remove movie from watchlist
userSchema.methods.removeMovieFromWatchlist = function(mediaId) {
  this.movieWatchlist = this.movieWatchlist.filter(
    item => item.mediaId !== mediaId
  );
  return this.save();
};

// Method to toggle like on a review
userSchema.methods.toggleReviewLike = function(reviewId) {
  const alreadyLiked = this.likedReviewIds.some(
    id => id.toString() === reviewId.toString()
  );

  if (alreadyLiked) {
    this.likedReviewIds = this.likedReviewIds.filter(
      id => id.toString() !== reviewId.toString()
    );
  } else {
    this.likedReviewIds.push(reviewId);
  }

  return this;
};

// Method to get watchlist summary
userSchema.methods.getWatchlistSummary = function() {
  const animeCount = this.animeWatchlist.reduce((sum, item) => {
    return item.status === 'Completed' ? sum + 1 : sum;
  }, 0);

  const movieCount = this.movieWatchlist.reduce((sum, item) => {
    return item.status === 'Watched' ? sum + 1 : sum;
  }, 0);

  return {
    anime: {
      total: this.animeWatchlist.length,
      completed: animeCount,
      watching: this.animeWatchlist.filter(i => i.status === 'Watching').length
    },
    movies: {
      total: this.movieWatchlist.length,
      watched: movieCount
    },
    totalReviews: this.writtenReviews.length
  };
};

module.exports = mongoose.model('User', userSchema);
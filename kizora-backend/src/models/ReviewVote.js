const mongoose = require('mongoose');

const reviewVoteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      required: true,
    },
    voteType: {
      type: String,
      enum: ['like', 'helpful'],
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate votes of the same type by the same user on the same review
reviewVoteSchema.index({ user: 1, review: 1, voteType: 1 }, { unique: true });
reviewVoteSchema.index({ review: 1, voteType: 1 });

module.exports = mongoose.model('ReviewVote', reviewVoteSchema);

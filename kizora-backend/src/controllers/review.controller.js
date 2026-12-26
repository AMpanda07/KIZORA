const mongoose = require('mongoose');
const Review = require('../models/Review');
const ReviewVote = require('../models/ReviewVote');
const User = require('../models/User');
const { isDBConnected } = require('../config/db');

const isValidRating = (val) => {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0.5 && n <= 10 && Math.round(n * 2) === n * 2;
};

const getSortOption = (sort) => {
  switch (sort) {
    case 'helpful':
      return { helpfulCount: -1, createdAt: -1 };
    case 'likes':
      return { likesCount: -1, createdAt: -1 };
    case 'highest':
      return { rating: -1, createdAt: -1 };
    case 'lowest':
      return { rating: 1, createdAt: -1 };
    default:
      return { createdAt: -1 };
  }
};

/**
 * Compute separate KIZORA community rating summary for a title.
 */
async function getCommunityRatingSummary(mediaType, mediaId) {
  if (!isDBConnected()) {
    return { averageRating: null, totalRatings: 0 };
  }
  const agg = await Review.aggregate([
    { $match: { mediaType, mediaId: String(mediaId) } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalRatings: { $sum: 1 },
      },
    },
  ]);
  if (!agg.length) {
    return { averageRating: null, totalRatings: 0 };
  }
  return {
    averageRating: Number(agg[0].averageRating.toFixed(1)),
    totalRatings: agg[0].totalRatings,
  };
}

exports.getCommunityRatingSummary = getCommunityRatingSummary;

exports.listLatestReviews = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(200).json({ success: true, reviews: [], total: 0 });
    }
    const { mediaType, sort = 'newest', page = 1, limit = 20, userId } = req.query;
    const filter = {};
    if (mediaType === 'anime' || mediaType === 'movie') filter.mediaType = mediaType;
    if (userId && mongoose.isValidObjectId(userId)) filter.user = userId;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort(getSortOption(sort))
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Review.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      reviews,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    console.error('[REVIEWS] listLatestReviews error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error fetching reviews.' });
  }
};

exports.getMediaReviews = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;
    if (!['anime', 'movie'].includes(mediaType) || !mediaId) {
      return res.status(400).json({ success: false, message: 'Valid mediaType (anime|movie) and mediaId are required.' });
    }

    if (!isDBConnected()) {
      return res.status(200).json({
        success: true,
        communityRating: { averageRating: null, totalRatings: 0 },
        reviews: [],
      });
    }

    const { sort = 'newest' } = req.query;
    const [reviews, communityRating] = await Promise.all([
      Review.find({ mediaType, mediaId: String(mediaId) })
        .sort(getSortOption(sort))
        .limit(100)
        .lean(),
      getCommunityRatingSummary(mediaType, mediaId),
    ]);

    // Attach current user's vote state if authenticated
    let userVotesMap = {};
    if (req.user?.id && reviews.length > 0) {
      const votes = await ReviewVote.find({
        user: req.user.id,
        review: { $in: reviews.map((r) => r._id) },
      }).lean();
      for (const v of votes) {
        const rid = String(v.review);
        if (!userVotesMap[rid]) userVotesMap[rid] = { liked: false, helpful: false };
        if (v.voteType === 'like') userVotesMap[rid].liked = true;
        if (v.voteType === 'helpful') userVotesMap[rid].helpful = true;
      }
    }

    const enriched = reviews.map((r) => ({
      ...r,
      userVotes: userVotesMap[String(r._id)] || { liked: false, helpful: false },
    }));

    return res.status(200).json({
      success: true,
      communityRating,
      reviews: enriched,
    });
  } catch (error) {
    console.error('[REVIEWS] getMediaReviews error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error fetching media reviews.' });
  }
};

exports.getReviewById = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID.' });
    }

    const review = await Review.findById(id).lean();
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    let userVotes = { liked: false, helpful: false };
    if (req.user?.id) {
      const votes = await ReviewVote.find({ user: req.user.id, review: review._id }).lean();
      userVotes = {
        liked: votes.some((v) => v.voteType === 'like'),
        helpful: votes.some((v) => v.voteType === 'helpful'),
      };
    }

    return res.status(200).json({
      success: true,
      review: { ...review, userVotes },
    });
  } catch (error) {
    console.error('[REVIEWS] getReviewById error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error fetching review.' });
  }
};

exports.createReview = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable. Configure MONGODB_URI.' });
    }

    const { mediaId, mediaType = 'anime', mediaTitle, mediaPoster = '', rating, headline = '', content = '', containsSpoilers = false } = req.body;
    if (!mediaId || !mediaTitle || rating === undefined) {
      return res.status(400).json({ success: false, message: 'mediaId, mediaTitle, and rating are required.' });
    }
    if (!['anime', 'movie'].includes(mediaType)) {
      return res.status(400).json({ success: false, message: 'mediaType must be anime or movie.' });
    }
    if (!isValidRating(rating)) {
      return res.status(400).json({ success: false, message: 'Rating must be between 0.5 and 10 in 0.5 increments.' });
    }

    const existing = await Review.findOne({
      user: req.user.id,
      mediaId: String(mediaId),
      mediaType,
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this title. Edit your existing review instead.' });
    }

    const userDoc = await User.findById(req.user.id).select('username displayName avatar');
    const review = await Review.create({
      user: req.user.id,
      authorName: userDoc?.displayName || userDoc?.username || req.user.username,
      authorAvatar: userDoc?.avatar || '',
      mediaId: String(mediaId),
      mediaType,
      mediaTitle: String(mediaTitle).trim(),
      mediaPoster: String(mediaPoster || ''),
      rating: Number(rating),
      headline: String(headline).trim().slice(0, 140),
      content: String(content).trim().slice(0, 4000),
      containsSpoilers: Boolean(containsSpoilers),
    });

    const communityRating = await getCommunityRatingSummary(mediaType, mediaId);

    return res.status(201).json({
      success: true,
      review,
      communityRating,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Duplicate review for this title is not allowed.' });
    }
    console.error('[REVIEWS] createReview error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error creating review.' });
  }
};

exports.updateReview = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID.' });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }
    if (String(review.user) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this review.' });
    }

    const { rating, headline, content, containsSpoilers } = req.body;
    if (rating !== undefined) {
      if (!isValidRating(rating)) {
        return res.status(400).json({ success: false, message: 'Rating must be between 0.5 and 10 in 0.5 increments.' });
      }
      review.rating = Number(rating);
    }
    if (headline !== undefined) review.headline = String(headline).trim().slice(0, 140);
    if (content !== undefined) review.content = String(content).trim().slice(0, 4000);
    if (containsSpoilers !== undefined) review.containsSpoilers = Boolean(containsSpoilers);
    review.edited = true;

    await review.save();
    const communityRating = await getCommunityRatingSummary(review.mediaType, review.mediaId);

    return res.status(200).json({
      success: true,
      review,
      communityRating,
    });
  } catch (error) {
    console.error('[REVIEWS] updateReview error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error updating review.' });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID.' });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }
    if (String(review.user) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this review.' });
    }

    await Promise.all([
      Review.deleteOne({ _id: review._id }),
      ReviewVote.deleteMany({ review: review._id }),
    ]);

    const communityRating = await getCommunityRatingSummary(review.mediaType, review.mediaId);

    return res.status(200).json({
      success: true,
      message: 'Review deleted.',
      communityRating,
    });
  } catch (error) {
    console.error('[REVIEWS] deleteReview error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error deleting review.' });
  }
};

exports.toggleVote = async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }
    const { id } = req.params;
    const { voteType = 'like' } = req.body;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID.' });
    }
    if (!['like', 'helpful'].includes(voteType)) {
      return res.status(400).json({ success: false, message: 'voteType must be like or helpful.' });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }
    if (String(review.user) === String(req.user.id)) {
      return res.status(400).json({ success: false, message: 'You cannot vote on your own review.' });
    }

    const existingVote = await ReviewVote.findOne({
      user: req.user.id,
      review: review._id,
      voteType,
    });

    const countField = voteType === 'like' ? 'likesCount' : 'helpfulCount';
    let active;

    if (existingVote) {
      await ReviewVote.deleteOne({ _id: existingVote._id });
      review[countField] = Math.max(0, (review[countField] || 0) - 1);
      active = false;
    } else {
      await ReviewVote.create({
        user: req.user.id,
        review: review._id,
        voteType,
      });
      review[countField] = (review[countField] || 0) + 1;
      active = true;
    }

    await review.save();

    return res.status(200).json({
      success: true,
      voteType,
      active,
      likesCount: review.likesCount,
      helpfulCount: review.helpfulCount,
    });
  } catch (error) {
    console.error('[REVIEWS] toggleVote error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error toggling vote.' });
  }
};

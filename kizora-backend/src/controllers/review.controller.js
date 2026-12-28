const mongoose = require('mongoose');
const Review = require('../models/Review');
const ReviewVote = require('../models/ReviewVote');
const User = require('../models/User');
const { isDBConnected } = require('../config/db');
const { loadState, saveState, newId } = require('../utils/fallbackStore');
const {
  fetchExternalReviewsForMedia,
  fetchLatestExternalReviews,
  getExternalReviewById,
} = require('../services/externalReviews.service');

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

const sortReviewsInMemory = (list, sort) => {
  const copy = [...list];
  copy.sort((a, b) => {
    if (sort === 'helpful') {
      if ((b.helpfulCount || 0) !== (a.helpfulCount || 0)) return (b.helpfulCount || 0) - (a.helpfulCount || 0);
    } else if (sort === 'likes') {
      if ((b.likesCount || 0) !== (a.likesCount || 0)) return (b.likesCount || 0) - (a.likesCount || 0);
    } else if (sort === 'highest') {
      if (b.rating !== a.rating) return b.rating - a.rating;
    } else if (sort === 'lowest') {
      if (a.rating !== b.rating) return a.rating - b.rating;
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  return copy;
};

async function getCommunityRatingSummary(mediaType, mediaId) {
  if (!isDBConnected()) {
    const store = loadState();
    const matching = store.reviews.filter(
      (r) => r.mediaType === mediaType && String(r.mediaId) === String(mediaId)
    );
    if (!matching.length) return { averageRating: null, totalRatings: 0 };
    const sum = matching.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return {
      averageRating: Number((sum / matching.length).toFixed(1)),
      totalRatings: matching.length,
    };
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
    const { mediaType, sort = 'newest', page = 1, limit = 20, userId } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    let localReviews = [];
    if (!isDBConnected()) {
      const store = loadState();
      localReviews = store.reviews.filter((r) => {
        if ((mediaType === 'anime' || mediaType === 'movie') && r.mediaType !== mediaType) return false;
        if (userId && String(r.user) !== String(userId)) return false;
        return true;
      });
    } else {
      const filter = {};
      if (mediaType === 'anime' || mediaType === 'movie') filter.mediaType = mediaType;
      if (userId && mongoose.isValidObjectId(userId)) filter.user = userId;
      localReviews = await Review.find(filter).sort(getSortOption(sort)).limit(50).lean();
    }

    const externalReviews = userId
      ? []
      : await fetchLatestExternalReviews({
          mediaType: mediaType === 'anime' || mediaType === 'movie' ? mediaType : '',
        });

    const combined = sortReviewsInMemory([...localReviews, ...externalReviews], sort);
    const reviews = combined.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return res.status(200).json({
      success: true,
      reviews,
      total: combined.length,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(combined.length / limitNum)),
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
    const { sort = 'newest' } = req.query;

    const [communityRating, externalReviews] = await Promise.all([
      getCommunityRatingSummary(mediaType, mediaId),
      fetchExternalReviewsForMedia(mediaType, mediaId),
    ]);

    let localEnriched = [];
    if (!isDBConnected()) {
      const store = loadState();
      const matching = store.reviews.filter(
        (r) => r.mediaType === mediaType && String(r.mediaId) === String(mediaId)
      );
      localEnriched = matching.map((r) => {
        const votes = req.user?.id
          ? store.reviewVotes.filter((v) => String(v.user) === String(req.user.id) && String(v.review) === String(r._id))
          : [];
        return {
          ...r,
          source: 'KIZORA',
          isExternal: false,
          userVotes: {
            liked: votes.some((v) => v.voteType === 'like'),
            helpful: votes.some((v) => v.voteType === 'helpful'),
          },
        };
      });
    } else {
      const reviews = await Review.find({ mediaType, mediaId: String(mediaId) })
        .sort(getSortOption(sort))
        .limit(100)
        .lean();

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

      localEnriched = reviews.map((r) => ({
        ...r,
        source: 'KIZORA',
        isExternal: false,
        userVotes: userVotesMap[String(r._id)] || { liked: false, helpful: false },
      }));
    }

    const combined = sortReviewsInMemory([...localEnriched, ...externalReviews], sort).slice(0, 100);
    return res.status(200).json({
      success: true,
      communityRating,
      reviews: combined,
    });
  } catch (error) {
    console.error('[REVIEWS] getMediaReviews error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error fetching media reviews.' });
  }
};

exports.getReviewById = async (req, res) => {
  try {
    const { id } = req.params;
    const ext = getExternalReviewById(id);
    if (ext) {
      return res.status(200).json({ success: true, review: ext });
    }
    if (!isDBConnected()) {
      const store = loadState();
      const review = store.reviews.find((r) => String(r._id) === String(id));
      if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
      const votes = req.user?.id
        ? store.reviewVotes.filter((v) => String(v.user) === String(req.user.id) && String(v.review) === String(review._id))
        : [];
      return res.status(200).json({
        success: true,
        review: {
          ...review,
          userVotes: {
            liked: votes.some((v) => v.voteType === 'like'),
            helpful: votes.some((v) => v.voteType === 'helpful'),
          },
        },
      });
    }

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
    const {
      mediaId,
      mediaType = 'anime',
      mediaTitle,
      mediaPoster = '',
      rating,
      headline = '',
      content = '',
      containsSpoilers = false,
    } = req.body;
    if (!mediaId || !mediaTitle || rating === undefined) {
      return res.status(400).json({ success: false, message: 'mediaId, mediaTitle, and rating are required.' });
    }
    if (!['anime', 'movie'].includes(mediaType)) {
      return res.status(400).json({ success: false, message: 'mediaType must be anime or movie.' });
    }
    if (!isValidRating(rating)) {
      return res.status(400).json({ success: false, message: 'Rating must be between 0.5 and 10 in 0.5 increments.' });
    }

    if (!isDBConnected()) {
      const store = loadState();
      const existing = store.reviews.find(
        (r) => String(r.user) === String(req.user.id) && r.mediaType === mediaType && String(r.mediaId) === String(mediaId)
      );
      if (existing) {
        return res.status(409).json({ success: false, message: 'You have already reviewed this title. Edit your existing review instead.' });
      }
      const userDoc = store.users.find((u) => String(u._id) === String(req.user.id));
      const now = new Date().toISOString();
      const review = {
        _id: newId(),
        user: String(req.user.id),
        authorName: userDoc?.displayName || userDoc?.username || req.user.username || 'Reviewer',
        authorAvatar: userDoc?.avatar || '',
        mediaId: String(mediaId),
        mediaType,
        mediaTitle: String(mediaTitle).trim(),
        mediaPoster: String(mediaPoster || ''),
        rating: Number(rating),
        headline: String(headline).trim().slice(0, 140),
        content: String(content).trim().slice(0, 4000),
        containsSpoilers: Boolean(containsSpoilers),
        likesCount: 0,
        helpfulCount: 0,
        edited: false,
        createdAt: now,
        updatedAt: now,
      };
      store.reviews.push(review);
      saveState();
      const communityRating = await getCommunityRatingSummary(mediaType, mediaId);
      return res.status(201).json({ success: true, review, communityRating });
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
    const { id } = req.params;
    const { rating, headline, content, containsSpoilers } = req.body;

    if (!isDBConnected()) {
      const store = loadState();
      const review = store.reviews.find((r) => String(r._id) === String(id));
      if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
      if (String(review.user) !== String(req.user.id)) {
        return res.status(403).json({ success: false, message: 'Not authorized to edit this review.' });
      }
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
      review.updatedAt = new Date().toISOString();
      saveState();
      const communityRating = await getCommunityRatingSummary(review.mediaType, review.mediaId);
      return res.status(200).json({ success: true, review, communityRating });
    }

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
    const { id } = req.params;
    if (!isDBConnected()) {
      const store = loadState();
      const idx = store.reviews.findIndex((r) => String(r._id) === String(id));
      if (idx === -1) return res.status(404).json({ success: false, message: 'Review not found.' });
      const review = store.reviews[idx];
      if (String(review.user) !== String(req.user.id)) {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this review.' });
      }
      store.reviews.splice(idx, 1);
      store.reviewVotes = store.reviewVotes.filter((v) => String(v.review) !== String(review._id));
      saveState();
      const communityRating = await getCommunityRatingSummary(review.mediaType, review.mediaId);
      return res.status(200).json({ success: true, message: 'Review deleted.', communityRating });
    }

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
    const { id } = req.params;
    const { voteType = 'like' } = req.body;
    if (!['like', 'helpful'].includes(voteType)) {
      return res.status(400).json({ success: false, message: 'voteType must be like or helpful.' });
    }

    if (!isDBConnected()) {
      const store = loadState();
      const review = store.reviews.find((r) => String(r._id) === String(id));
      if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
      if (String(review.user) === String(req.user.id)) {
        return res.status(400).json({ success: false, message: 'You cannot vote on your own review.' });
      }
      const existingIdx = store.reviewVotes.findIndex(
        (v) => String(v.user) === String(req.user.id) && String(v.review) === String(review._id) && v.voteType === voteType
      );
      const countField = voteType === 'like' ? 'likesCount' : 'helpfulCount';
      let active;
      if (existingIdx !== -1) {
        store.reviewVotes.splice(existingIdx, 1);
        review[countField] = Math.max(0, (review[countField] || 0) - 1);
        active = false;
      } else {
        store.reviewVotes.push({ _id: newId(), user: String(req.user.id), review: String(review._id), voteType });
        review[countField] = (review[countField] || 0) + 1;
        active = true;
      }
      saveState();
      return res.status(200).json({
        success: true,
        voteType,
        active,
        likesCount: review.likesCount,
        helpfulCount: review.helpfulCount,
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID.' });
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

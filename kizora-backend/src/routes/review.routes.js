const express = require('express');
const {
  createReview,
  getReviews,
  likeReview,
  deleteReview,
  getReviewById,
  getUserReviews
} = require('../controllers/review.controller');

const router = express.Router();

// POST /api/reviews - Create a new review (or update existing)
router.post('/', createReview);

/**
 * GET /api/reviews/:mediaId
 * @desc    Get all reviews for an anime/movie
 * @access  Public
 * @param   {String} mediaId - anime or movie ID
 * @param   {String} [mediaType] - 'anime' or 'movie', defaults to 'anime'
 */
router.get('/:mediaId', getReviews);

/**
 * GET /api/reviews/:mediaId/:mediaType
 * @desc    Get reviews with explicit media type
 */
router.get('/:mediaId/:mediaType', getReviews);

/**
 * POST /api/reviews/:id/like - Like a review
 * @access  Private (requires userId in body)
 */
router.post('/:id/like', likeReview);

/**
 * DELETE /api/reviews/:id - Delete a review
 */
router.delete('/:id', deleteReview);

/**
 * GET /api/reviews/:id - Get review by ID
 */
router.get('/:id', getReviewById);

/**
 * GET /api/users/:username/reviews - Get user's reviews
 * @access  Public
 */
router.get('/users/:username/reviews', getUserReviews);

module.exports = router;
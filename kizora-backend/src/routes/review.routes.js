const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { requireAuth, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, reviewController.listLatestReviews);
router.get('/media/:mediaType/:mediaId', optionalAuth, reviewController.getMediaReviews);
router.get('/:id', optionalAuth, reviewController.getReviewById);

router.post('/', requireAuth, reviewController.createReview);
router.put('/:id', requireAuth, reviewController.updateReview);
router.delete('/:id', requireAuth, reviewController.deleteReview);
router.post('/:id/vote', requireAuth, reviewController.toggleVote);

module.exports = router;

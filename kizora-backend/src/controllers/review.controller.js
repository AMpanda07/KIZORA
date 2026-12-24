const Review = require('../models/Review');
const User = require('../models/User');

// Create a new review for anime/movie
exports.createReview = async (req, res) => {
  try {
    const { mediaId, title, rating, review: reviewText, author, mediaType, containsSpoilers } = req.body;

    if (!mediaId || !title || !rating || !author) {
      return res.status(400).json({ message: 'Missing required fields: mediaId, title, rating, author' });
    }

    if (rating < 0.5 || rating > 10 || rating % 0.5 !== 0) {
      return res.status(400).json({ message: 'Rating must be between 0.5 and 10 in 0.5 increments' });
    }

    // Check for duplicate review from same user (unless editing existing)
    const existingReview = await Review.findOne({ mediaId, mediaType, author: author.toLowerCase() });

    let newReview;
    if (existingReview) {
      // Update existing review
      newReview = await existingReview.updateContent({ review: reviewText, rating });
      newReview.author = author;
    } else {
      // Create new review
      newReview = new Review({
        mediaId,
        mediaType: mediaType || 'anime',
        title,
        rating,
        review: reviewText || '',
        author,
        containsSpoilers: containsSpoilers || false
      });

      await newReview.save();
    }

    // Populate author info for response
    const populatedReview = await Review.findById(newReview._id)
      .populate('author', 'username profilePhoto');

    res.status(201).json({
      success: true,
      data: populatedReview,
      message: existingReview ? 'Review updated successfully' : 'Review created successfully'
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ message: 'Server error creating review' });
  }
};

// Get all reviews for anime/movie
exports.getReviews = async (req, res) => {
  try {
    const { mediaId, mediaType } = req.params;

    if (!mediaId) {
      return res.status(400).json({ message: 'mediaId parameter is required' });
    }

    // Build query
    const query = { mediaId };
    if (mediaType) {
      query.mediaType = mediaType;
    } else {
      query.mediaType = 'anime'; // default to anime
    }

    // Get reviews sorted by likes (most helpful first) then newest
    const reviews = await Review.find(query)
      .sort({ likes: -1, createdAt: -1 })
      .limit(100);

    // Enrich with user info for display
    const enrichedReviews = await Promise.all(reviews.map(async review => {
      const authorInfo = await User.findOne({ username: review.author })
        .select('username profilePhoto');
      return {
        ...review.toObject(),
        authorInfo
      };
    }));

    res.json({
      success: true,
      count: enrichedReviews.length,
      data: enrichedReviews
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ message: 'Server error fetching reviews' });
  }
};

// Like a review
exports.likeReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body; // User ID from authenticated session

    if (!userId) {
      return res.status(400).json({ message: 'User ID required for like' });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user already liked
    if (review.likedBy.some(id => id.toString() === userId)) {
      return res.status(400).json({ message: 'Already liked this review' });
    }

    const updatedReview = await review.like(userId);
    await updatedReview.save();

    res.json({
      success: true,
      data: { likes: updatedReview.likes },
      message: 'Review liked successfully'
    });
  } catch (error) {
    console.error('Like review error:', error);
    res.status(500).json({ message: 'Server error liking review' });
  }
};

// Delete a review
exports.deleteReview = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedReview = await Review.findByIdAndDelete(id);
    if (!deletedReview) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Also remove from user's writtenReviews list if needed
    await User.updateMany(
      { writtenReviews: deletedReview._id },
      { $pull: { writtenReviews: deletedReview._id } }
    );

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ message: 'Server error deleting review' });
  }
};

// Get review by ID
exports.getReviewById = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id)
      .populate('author', 'username profilePhoto');

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    res.json({
      success: true,
      data: review
    });
  } catch (error) {
    console.error('Get review by ID error:', error);
    res.status(500).json({ message: 'Server error fetching review' });
  }
};

// Get user's reviews
exports.getUserReviews = async (req, res) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get review IDs from user
    const reviewIds = user.writtenReviews;

    const reviews = await Review.find({ _id: { $in: reviewIds } })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({ message: 'Server error fetching user reviews' });
  }
};
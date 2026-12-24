import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

// Base API URL - adjust based on deployment
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://kizora-backend.vercel.app';

/**
 * Custom hook for review operations (CRUD + like)
 * Supports both anime and movie reviews
 * Uses AbortController for request cancellation on unmount
 */
export const useReviews = (mediaId, mediaType = 'anime') => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [myReview, setMyReview] = useState(null);
  const abortController = useRef();

  // Memoized fetchReviews using useRef to avoid re-creation on every render
  const fetchReviewsRef = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/reviews/${mediaId}`,
        {
          params: { mediaType },
          signal: abortController.current.signal
        }
      );

      setReviews(response.data.data || []);
      setLoading(false);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Fetch reviews error:', err);
        setError('Failed to fetch reviews');
        setLoading(false);
      }
    }
  }, [mediaId, mediaType]);

  useEffect(() => {
    abortController.current = new AbortController();

    // Fetch reviews for the specified media
    fetchReviewsRef();

    return () => {
      abortController.current.abort();
    };
  }, [mediaId, mediaType, fetchReviewsRef]);

  const createReview = async (reviewData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/reviews`,
        {
          ...reviewData,
          mediaId,
          mediaType: mediaType || 'anime'
        },
        { signal: abortController.current.signal }
      );

      setMyReview(response.data.data);
      setReviews(prev => [response.data.data, ...prev].slice(0, 100)); // Prepend new review
      setLoading(false);
      return response.data.data;
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Create review error:', err);
        setError('Failed to create review');
        setLoading(false);
      }
      throw err;
    }
  };

  const updateReview = async (reviewId, updatedData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/reviews/${reviewId}`,
        updatedData,
        { signal: abortController.current.signal }
      );

      // Update local state
      setReviews(prev => prev.map(r => r._id === reviewId ? { ...r, ...response.data.data } : r));
      if (myReview && myReview._id === reviewId) {
        setMyReview({ ...myReview, ...response.data.data });
      }
      setLoading(false);
      return response.data.data;
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Update review error:', err);
        setError('Failed to update review');
        setLoading(false);
      }
      throw err;
    }
  };

  const deleteReview = async (reviewId) => {
    setLoading(true);
    setError(null);

    try {
      await axios.delete(
        `${API_BASE_URL}/api/reviews/${reviewId}`,
        { signal: abortController.current.signal }
      );

      // Remove from local state
      setReviews(prev => prev.filter(r => r._id !== reviewId));
      if (myReview && myReview._id === reviewId) {
        setMyReview(null);
      }
      setLoading(false);
      return true;
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Delete review error:', err);
        setError('Failed to delete review');
        setLoading(false);
      }
      throw err;
    }
  };

  const likeReview = async (reviewId, userId) => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/reviews/${reviewId}/like`,
        { userId },
        { signal: abortController.current.signal }
      );

      // Update like count in local state
      setReviews(prev => prev.map(r =>
        r._id === reviewId ? { ...r, likes: response.data.data.likes } : r
      ));
      if (myReview && myReview._id === reviewId) {
        setMyReview({ ...myReview, likes: response.data.data.likes });
      }
      setLoading(false);
      return response.data.data;
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Like review error:', err);
        setError('Failed to like review');
        setLoading(false);
      }
      throw err;
    }
  };

  return {
    reviews,
    loading,
    error,
    myReview,
    createReview,
    updateReview,
    deleteReview,
    likeReview,
    refreshReviews: fetchReviewsRef,
    setReviews
  };
};
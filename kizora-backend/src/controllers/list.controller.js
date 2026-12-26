const UserList = require('../models/UserList');
const { isDBConnected } = require('../config/db');
const { loadState, saveState, newId } = require('../utils/fallbackStore');

exports.getUserLists = async (req, res) => {
  try {
    const { mediaType, status } = req.query;
    if (!isDBConnected()) {
      const store = loadState();
      const items = store.userLists
        .filter((item) => {
          if (String(item.user) !== String(req.user.id)) return false;
          if ((mediaType === 'anime' || mediaType === 'movie') && item.mediaType !== mediaType) return false;
          if (status && item.status !== status) return false;
          return true;
        })
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      return res.status(200).json({ success: true, items });
    }

    const filter = { user: req.user.id };
    if (mediaType === 'anime' || mediaType === 'movie') filter.mediaType = mediaType;
    if (status) filter.status = status;

    const items = await UserList.find(filter).sort({ updatedAt: -1 }).lean();
    return res.status(200).json({ success: true, items });
  } catch (error) {
    console.error('[LISTS] getUserLists error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error fetching watchlist.' });
  }
};

exports.upsertListItem = async (req, res) => {
  try {
    const {
      mediaId,
      mediaType = 'anime',
      title,
      poster = '',
      year = '',
      status = 'Planning',
      personalRating = null,
      episodesWatched = 0,
      totalEpisodes = null,
      notes = '',
    } = req.body;
    if (!mediaId || !title) {
      return res.status(400).json({ success: false, message: 'mediaId and title are required.' });
    }
    if (!['anime', 'movie'].includes(mediaType)) {
      return res.status(400).json({ success: false, message: 'mediaType must be anime or movie.' });
    }

    if (!isDBConnected()) {
      const store = loadState();
      const now = new Date().toISOString();
      let item = store.userLists.find(
        (l) =>
          String(l.user) === String(req.user.id) &&
          l.mediaType === mediaType &&
          String(l.mediaId) === String(mediaId)
      );
      const payload = {
        user: String(req.user.id),
        mediaId: String(mediaId),
        mediaType,
        title: String(title).trim(),
        poster: String(poster || ''),
        year: String(year || ''),
        status,
        personalRating: personalRating !== null && personalRating !== '' ? Number(personalRating) : null,
        episodesWatched: Math.max(0, Number(episodesWatched) || 0),
        totalEpisodes: totalEpisodes ? Number(totalEpisodes) : null,
        notes: String(notes || '').slice(0, 500),
        updatedAt: now,
      };
      if (item) {
        Object.assign(item, payload);
      } else {
        item = { _id: newId(), ...payload, createdAt: now };
        store.userLists.push(item);
      }
      saveState();
      return res.status(200).json({ success: true, item });
    }

    const item = await UserList.findOneAndUpdate(
      { user: req.user.id, mediaId: String(mediaId), mediaType },
      {
        $set: {
          title: String(title).trim(),
          poster: String(poster || ''),
          year: String(year || ''),
          status,
          personalRating: personalRating !== null && personalRating !== '' ? Number(personalRating) : null,
          episodesWatched: Math.max(0, Number(episodesWatched) || 0),
          totalEpisodes: totalEpisodes ? Number(totalEpisodes) : null,
          notes: String(notes || '').slice(0, 500),
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    return res.status(200).json({ success: true, item });
  } catch (error) {
    console.error('[LISTS] upsertListItem error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error saving watchlist item.' });
  }
};

exports.removeListItem = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;
    if (!isDBConnected()) {
      const store = loadState();
      const idx = store.userLists.findIndex(
        (l) =>
          String(l.user) === String(req.user.id) &&
          l.mediaType === mediaType &&
          String(l.mediaId) === String(mediaId)
      );
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Watchlist item not found.' });
      }
      store.userLists.splice(idx, 1);
      saveState();
      return res.status(200).json({ success: true, message: 'Removed from watchlist.' });
    }

    const deleted = await UserList.findOneAndDelete({
      user: req.user.id,
      mediaType,
      mediaId: String(mediaId),
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Watchlist item not found.' });
    }

    return res.status(200).json({ success: true, message: 'Removed from watchlist.' });
  } catch (error) {
    console.error('[LISTS] removeListItem error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error removing watchlist item.' });
  }
};

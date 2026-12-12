const STORAGE_KEY = 'kizora-progress';
const MAX_ENTRIES = 20;

/**
 * Save/update watch progress for an anime. Call when the player loads an episode.
 * @param {object} entry - { id, title, coverImage, episode, totalEpisodes }
 */
export function saveWatchProgress({ id, title, coverImage, image, episode, totalEpisodes }) {
  if (typeof window === 'undefined' || !id) return;
  try {
    const list = getWatchProgress();
    const filtered = list.filter((item) => item.id !== String(id));
    filtered.unshift({
      id: String(id),
      title: title || 'Unknown',
      coverImage: coverImage || image || '',
      episode: Number(episode) || 1,
      totalEpisodes: Number(totalEpisodes) || null,
      at: Date.now(),
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered.slice(0, MAX_ENTRIES)));
  } catch {
    // localStorage unavailable — progress is best-effort
  }
}

/** Get watch progress entries, most recently watched first. */
export function getWatchProgress() {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Remove a single entry (e.g., finished or user dismissed). */
export function removeWatchProgress(id) {
  if (typeof window === 'undefined') return;
  try {
    const list = getWatchProgress().filter((item) => item.id !== String(id));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

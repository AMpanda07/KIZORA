const { anilistPost } = require('../utils/anilistClient');

// Simple in-memory cache for schedule data (15 minutes TTL)
const scheduleCache = new Map();
const CACHE_TTL_MS = 15 * 60 * 1000;

/**
 * Format a Date object or Epoch seconds to Asia/Kolkata date and time components
 */
const formatInTimezone = (dateOrEpochSec, timeZone = 'Asia/Kolkata') => {
  const d = typeof dateOrEpochSec === 'number' ? new Date(dateOrEpochSec * 1000) : dateOrEpochSec;
  let tz = timeZone || 'Asia/Kolkata';
  try {
    d.toLocaleDateString('en-CA', { timeZone: tz });
  } catch {
    tz = 'Asia/Kolkata';
  }

  const dateStr = d.toLocaleDateString('en-CA', { timeZone: tz });
  const timeStr = d.toLocaleTimeString('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const weekday = d.toLocaleDateString('en-US', { timeZone: tz, weekday: 'long' });
  const dayName = d.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short' }).toUpperCase();
  const dayNumber = parseInt(d.toLocaleDateString('en-US', { timeZone: tz, day: 'numeric' }), 10);

  return { dateStr, timeStr, weekday, dayName, dayNumber, timeZone: tz };
};

/**
 * Fetch raw airing schedule from AniList GraphQL for a given timestamp window
 */
const fetchAniListAiringSchedule = async (startSec, endSec) => {
  const query = `
    query ($airingAt_greater: Int, $airingAt_lesser: Int, $page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          hasNextPage
        }
        airingSchedules(
          airingAt_greater: $airingAt_greater
          airingAt_lesser: $airingAt_lesser
          sort: TIME
        ) {
          id
          airingAt
          episode
          media {
            id
            idMal
            title {
              romaji
              english
              native
            }
            coverImage {
              extraLarge
              large
            }
            bannerImage
            genres
            status
            format
            episodes
            averageScore
          }
        }
      }
    }
  `;

  let allSchedules = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= 3) { // fetch max 3 pages (150 items)
    const response = await anilistPost(query, {
      airingAt_greater: startSec,
      airingAt_lesser: endSec,
      page,
      perPage: 50
    }, { timeout: 8000 });

    const pageData = response.data?.data?.Page;
    const items = pageData?.airingSchedules || [];
    allSchedules.push(...items);
    hasNext = Boolean(pageData?.pageInfo?.hasNextPage);
    page++;
  }

  return allSchedules;
};

/**
 * Controller: getWeeklySchedule
 * Serves real weekly airing schedule grouped by Monday..Sunday in Asia/Kolkata timezone
 */
const getWeeklySchedule = async (req, res) => {
  try {
    const weekOffset = parseInt(req.query.weekOffset || '0', 10) || 0;
    const requestedTz = req.query.timezone || 'Asia/Kolkata';
    const now = new Date();
    const todayInfo = formatInTimezone(now, requestedTz);
    const tz = todayInfo.timeZone;
    const cacheKey = `schedule:week:${weekOffset}:${tz}`;

    const cached = scheduleCache.get(cacheKey);
    if (cached && Date.now() < cached.expiry) {
      return res.status(200).json(cached.data);
    }

    const todayStr = todayInfo.dateStr;
    const tzNow = new Date(now.toLocaleString('en-US', { timeZone: tz }));
    const dayOfWeek = tzNow.getDay();
    const distToMon = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;

    const monDate = new Date(tzNow);
    monDate.setDate(tzNow.getDate() + distToMon + (weekOffset * 7));
    monDate.setHours(0, 0, 0, 0);

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monDate);
      d.setDate(monDate.getDate() + i);
      const info = formatInTimezone(d, tz);
      weekDays.push({
        date: info.dateStr,
        weekday: info.weekday,
        dayName: info.dayName,
        dayNumber: info.dayNumber,
        isToday: info.dateStr === todayStr,
        events: []
      });
    }

    // Start & End timestamps for AniList query (convert to seconds)
    // Buffer start by -12h and end by +12h to handle timezone boundaries safely
    const startSec = Math.floor(monDate.getTime() / 1000) - (12 * 3600);
    const endSec = Math.floor((monDate.getTime() + (7 * 24 * 3600 * 1000)) / 1000) + (12 * 3600);

    console.log(`[SCHEDULE] Querying AniList for week offset ${weekOffset} (${weekDays[0].date} to ${weekDays[6].date})`);

    // 3. Query AniList
    const rawSchedules = await fetchAniListAiringSchedule(startSec, endSec);
    const nowSec = Math.floor(Date.now() / 1000);

    // 4. Map raw AniList items and group into the 7 week days
    for (const item of rawSchedules) {
      if (!item || !item.media) continue;

      const eventTime = formatInTimezone(item.airingAt, tz);
      const targetDayIndex = weekDays.findIndex(d => d.date === eventTime.dateStr);

      if (targetDayIndex !== -1) {
        const diffSec = item.airingAt - nowSec;
        let timeUntilAiring = 'Aired';

        if (diffSec > 0) {
          const hours = Math.floor(diffSec / 3600);
          const mins = Math.floor((diffSec % 3600) / 60);
          if (hours > 24) {
            const days = Math.floor(hours / 24);
            timeUntilAiring = `In ${days}d ${hours % 24}h`;
          } else if (hours > 0) {
            timeUntilAiring = `In ${hours}h ${mins}m`;
          } else {
            timeUntilAiring = `In ${mins}m`;
          }
        }

        const media = item.media;
        const title = media.title?.english || media.title?.romaji || 'Untitled Anime';
        const japaneseTitle = media.title?.native || media.title?.romaji || title;

        weekDays[targetDayIndex].events.push({
          id: item.id.toString(),
          animeId: media.id.toString(),
          malId: media.idMal || media.id,
          title,
          japaneseTitle,
          episode: item.episode,
          airingAt: item.airingAt,
          airingTime: eventTime.timeStr,
          coverImage: media.coverImage?.extraLarge || media.coverImage?.large,
          bannerImage: media.bannerImage || media.coverImage?.extraLarge,
          genres: media.genres || ['Action'],
          score: media.averageScore ? (media.averageScore / 10).toFixed(1) : null,
          status: diffSec <= 0 ? 'AIRED' : 'UPCOMING',
          timeUntilAiring
        });
      }
    }

    // 5. Sort events chronologically within each day
    for (const day of weekDays) {
      day.events.sort((a, b) => a.airingAt - b.airingAt);
    }

    const payload = {
      success: true,
      weekOffset,
      timezone: tz,
      weekRange: {
        start: weekDays[0].date,
        end: weekDays[6].date
      },
      days: weekDays
    };

    // Save in cache (15 min)
    scheduleCache.set(cacheKey, { data: payload, expiry: Date.now() + CACHE_TTL_MS });

    return res.status(200).json(payload);
  } catch (error) {
    console.error(`[SCHEDULE ERROR] ${error.message}`);
    return res.status(500).json({
      success: false,
      source: 'anilist',
      error: 'SCHEDULE_UNAVAILABLE',
      message: 'Schedule unavailable'
    });
  }
};

module.exports = {
  getWeeklySchedule
};

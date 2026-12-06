const formatKolkataDateTime = (dateOrEpochSec) => {
  const d = typeof dateOrEpochSec === 'number' ? new Date(dateOrEpochSec * 1000) : dateOrEpochSec;
  const dateStr = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const timeStr = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
  const weekday = d.toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' });
  const dayName = d.toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short' }).toUpperCase();
  const dayNumber = parseInt(d.toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', day: 'numeric' }), 10);
  return { dateStr, timeStr, weekday, dayName, dayNumber };
};

const now = new Date();
const todayKolkataStr = formatKolkataDateTime(now).dateStr;
const kolkataNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
const dayOfWeek = kolkataNow.getDay();
const distToMon = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;

const monDate = new Date(kolkataNow);
monDate.setDate(kolkataNow.getDate() + distToMon + (0 * 7));
monDate.setHours(0, 0, 0, 0);

console.log('todayKolkataStr:', todayKolkataStr);
console.log('kolkataNow:', kolkataNow);
console.log('dayOfWeek:', dayOfWeek);
console.log('distToMon:', distToMon);
console.log('monDate:', monDate);
console.log('monDate.getTime():', monDate.getTime());

// Fixed calculation
const startSec = Math.floor(monDate.getTime() / 1000) - (12 * 3600);
const endSec = Math.floor((monDate.getTime() + (7 * 24 * 3600 * 1000)) / 1000) + (12 * 3600);

console.log('startSec:', startSec, '(', new Date(startSec * 1000).toISOString(), ')');
console.log('endSec:', endSec, '(', new Date(endSec * 1000).toISOString(), ')');

// Test query
const axios = require('axios');
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const query = `query ($airingAt_greater: Int, $airingAt_lesser: Int, $page: Int, $perPage: Int) { Page(page: $page, perPage: $perPage) { pageInfo { hasNextPage } airingSchedules( airingAt_greater: $airingAt_greater airingAt_lesser: $airingAt_lesser sort: TIME ) { id airingAt episode media { id idMal title { romaji english native } coverImage { extraLarge large } bannerImage genres status format episodes averageScore } } } }`;

axios.post('https://graphql.anilist.co', { query, variables: { airingAt_greater: startSec, airingAt_lesser: endSec, page: 1, perPage: 50 } }, { timeout: 8000, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': USER_AGENT, 'Origin': 'https://anilist.co', 'Referer': 'https://anilist.co/' } }).then(r => { console.log('Success:', r.data.data.Page.airingSchedules.length); }).catch(e => { console.log('Error:', e.message); if (e.response) console.log('Status:', e.response.status, 'Data:', JSON.stringify(e.response.data)); });
const axios = require('axios');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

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

const startSec = Math.floor(Date.now() / 1000) - (12 * 3600);
const endSec = startSec + (7 * 24 * 3600) + (12 * 3600);

axios.post('https://graphql.anilist.co', {
  query,
  variables: {
    airingAt_greater: startSec,
    airingAt_lesser: endSec,
    page: 1,
    perPage: 50
  }
}, {
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': USER_AGENT,
    'Origin': 'https://anilist.co',
    'Referer': 'https://anilist.co/'
  }
}).then(r => {
  console.log('Success! Status:', r.status);
  console.log('Items:', r.data.data.Page.airingSchedules.length);
}).catch(e => {
  console.log('Error:', e.message);
  if (e.response) {
    console.log('Response status:', e.response.status);
    console.log('Response data:', JSON.stringify(e.response.data, null, 2));
  }
});
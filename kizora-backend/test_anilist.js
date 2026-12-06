const axios = require('axios');

const query = `
  query ($perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(type: ANIME, sort: POPULARITY_DESC) {
        id
        title {
          romaji
          english
        }
        coverImage {
          large
        }
        genres
      }
    }
  }
`;

axios.post('https://graphql.anilist.co', { query, variables: { perPage: 6 } }, { timeout: 15000 })
  .then(r => {
    console.log('Success! Media count:', r.data.data.Page.media.length);
    console.log(JSON.stringify(r.data.data.Page.media, null, 2));
  })
  .catch(e => console.log('Error:', e.message));
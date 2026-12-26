const axios = require('axios');

async function testAniList() {
  try {
    const query = `
      query ($id: Int) {
        Media(id: $id, type: ANIME) {
          id
          title { romaji english native }
          description
          coverImage { large extraLarge }
          episodes
          status
          averageScore
          genres
          seasonYear
        }
      }
    `;
    
    const response = await axios.post('https://graphql.anilist.co', {
      query,
      variables: { id: 1 }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      timeout: 15000
    });
    
    console.log('AniList Response Status:', response.status);
    const data = response.data.data?.Media;
    if (data) {
      console.log('Title:', data.title?.english);
      console.log('ID:', data.id);
    }
  } catch (error) {
    console.log('Error:', error.message);
    if (error.response) {
      console.log('Response Status:', error.response.status);
      console.log('Response Data:', error.response.data);
    }
  }
}

testAniList();
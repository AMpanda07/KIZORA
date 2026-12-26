// Debug script to test the full route flow
const http = require('http');

function testInfoEndpoint(animeId = '1') {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:5000/api/provider/info/${animeId}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          console.log('Status:', res.statusCode);
          console.log('Response keys:', Object.keys(parsed));
          if (parsed.title) {
            console.log('Title:', parsed.title);
            console.log('Has tmdb:', !!parsed.tmdb);
            console.log('Score:', parsed.score);
          } else if (parsed.error) {
            console.log('Error:', parsed.error);
          }
          resolve(parsed);
        } catch (e) {
          console.log('Raw response:', data);
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

testInfoEndpoint('1')
  .then(() => testInfoEndpoint('5114')) // Fullmetal Alchemist
  .then(() => testInfoEndpoint('16498')) // Attack on Titan
  .catch(console.error);
const http = require('http');

const animeId = '1'; // Demon Slayer

http.get(`http://localhost:5000/api/provider/info/${animeId}`, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    try {
      const parsed = JSON.parse(data);
      console.log('Response:', JSON.stringify(parsed, null, 2).substring(0, 2000));
    } catch (e) {
      console.log('Raw response:', data);
    }
  });
}).on('error', console.error);
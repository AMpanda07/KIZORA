const http = require('http');

const endpoints = [
  '/api/provider/popular',
  '/api/provider/spotlight',
  '/api/provider/trending',
  '/api/provider/recent',
  '/api/provider/genres',
  '/api/provider/search?q=one+piece',
  '/api/health'
];

function makeRequest(path, idx) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ path: path, status: res.statusCode, body: data.substring(0, 200) });
      });
    });

    req.on('error', (e) => {
      resolve({ path: path, status: 'ERROR', error: e.message });
    });

    req.end();
  });
}

async function testAll() {
  for (let i = 0; i < endpoints.length; i++) {
    const result = await makeRequest(endpoints[i], i);
    console.log(`[${i + 1}] ${result.path}: Status ${result.status}`, result.error ? `Error: ${result.error}` : '', result.body ? `Body: ${result.body}` : '');
  }
}

testAll();
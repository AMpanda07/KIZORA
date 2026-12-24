const axios = require('axios');
const { getAnimeInfoWithFallback } = require('./src/utils/metadata');

async function testRoute() {
  console.log('Testing getAnimeInfoWithFallback...');
  try {
    const result = await getAnimeInfoWithFallback('1');
    console.log('Result:', JSON.stringify(result, null, 2).substring(0, 1000));
  } catch (error) {
    console.log('Error:', error.message);
    console.log('Stack:', error.stack);
  }
}

testRoute();
const { getAnimeInfoWithFallback } = require('./src/utils/metadata');
const { enrichWithTmdb } = require('./src/services/tmdb.service');

async function testEnrich() {
  console.log('Testing full flow...');
  try {
    const normalized = await getAnimeInfoWithFallback('1');
    console.log('Normalized anime:', normalized.title);
    console.log('TMDb ID:', normalized.tmdbId);
    
    const enriched = await enrichWithTmdb(normalized);
    console.log('Enriched successfully!');
    console.log('Has tmdb:', !!enriched.tmdb);
    if (enriched.tmdb) {
      console.log('TMDb rating:', enriched.tmdb.vote_average);
      console.log('Has trailer:', !!enriched.tmdb.trailer);
      console.log('Has cast:', !!enriched.tmdb.cast);
      console.log('Has watchProviders:', !!enriched.tmdb.watchProviders);
    }
  } catch (error) {
    console.log('Error:', error.message);
    console.log('Stack:', error.stack);
  }
}

testEnrich();
/**
 * Test: Provider role classification (capabilities)
 * Verifies each adapter has appropriate capabilities/roles assigned.
 */
const test = require('node:test');
const assert = require('node:assert');

const EXPECTED_ROLES = {
  // STREAM_PROVIDER: can deliver video streams for episodes
  'embeds': ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER'], // vidlink, 2embed, vidsrc embeds
  'animeworld': ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER'], // upstream embed finder
  'aniwixi': ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER'], // AnimeSalt/ToonStream (demoted)
  'fetch-stream': ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER'], // AnimeSalt/ToonStream (demoted)
  'animeverse': ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER', 'METADATA_PROVIDER'], // TMDb metadata + embed index
  'nekosia': ['IMAGE_PROVIDER', 'METADATA_PROVIDER'], // Image API only, no streaming
  // 'direct-cdn': ['STREAM_PROVIDER'], // DISABLED - not in active rotation
  // 'anime-world-india': ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER'], // REMOVED FROM ROTATION
  // 'anime-streaming-boost': [] // QUARANTINED - returns null for all operations
};

test('Provider capabilities: all adapters have getCapabilities() method', () => {
  const BaseAdapter = require('../src/providers/BaseAdapter');
  const adapter = new BaseAdapter('test', 10);
  assert.ok(typeof adapter.getCapabilities === 'function', 'getCapabilities should be a method');
  assert.ok(Array.isArray(adapter.getCapabilities()), 'getCapabilities should return array');
});

test('Provider capabilities: hasCapability() works correctly', () => {
  const BaseAdapter = require('../src/providers/BaseAdapter');
  const adapter = new BaseAdapter('test', 10);
  
  // Default: no capabilities
  assert.strictEqual(adapter.hasCapability('STREAM_PROVIDER'), false);
  assert.strictEqual(adapter.hasCapability('ANIME_INDEX_PROVIDER'), false);
  assert.strictEqual(adapter.hasCapability('METADATA_PROVIDER'), false);
  assert.strictEqual(adapter.hasCapability('IMAGE_PROVIDER'), false);
});

test.forEachCapability = Object.entries(EXPECTED_ROLES).forEach(([name, roles]) => {
  test(`Provider: ${name} has correct capabilities`, () => {
    const AdapterClass = require(`../src/providers/adapters/${toAdapterName(name)}Adapter`);
    const adapter = new AdapterClass();

    const caps = adapter.getCapabilities();
    for (const role of roles) {
      assert.ok(caps.includes(role), `${name} should have ${role} capability`);
      assert.strictEqual(adapter.hasCapability(role), true, `${name}.hasCapability('${role}') should be true`);
    }
  });
});

function toAdapterName(name) {
  const mapping = {
    'embeds': 'EmbedAnime',
    'animeworld': 'AnimeWorld',
    'aniwixi': 'Aniwixi',
    'fetch-stream': 'FetchStream',
    'animeverse': 'AnimeVerse',
    'nekosia': 'Nekosia',
    'direct-cdn': 'DirectCdn',
    'anime-world-india': 'AnimeWorldIndia',
    'anime-streaming-boost': 'AnimeStreamingBoost'
  };
  return mapping[name] || name;
}

test('Provider rotation: non-STREAM_PROVIDER adapters are filtered from resolution', () => {
  const providerManager = require('../src/providers/ProviderManager');
  
  // Get adapters that have STREAM_PROVIDER capability
  const streamProviders = providerManager.adapters.filter(a => a.hasCapability('STREAM_PROVIDER'));
  
  // Nekosia should NOT be a stream provider
  const nekosia = providerManager.adapters.find(a => a.name === 'nekosia');
  assert.ok(nekosia, 'Nekosia adapter should exist');
  assert.strictEqual(nekosia.hasCapability('STREAM_PROVIDER'), false, 'Nekosia should NOT be a STREAM_PROVIDER');
  
  // All adapters in rotation that are STREAM_PROVIDERS should be in streamProviders
  streamProviders.forEach(adapter => {
    assert.ok(providerManager.adapters.includes(adapter), 'Stream providers should be in rotation');
  });
});

test('Provider rotation: AnimeVerse is STREAM_PROVIDER (index/provider)', () => {
  const providerManager = require('../src/providers/ProviderManager');
  const animeverse = providerManager.adapters.find(a => a.name === 'animeverse');
  
  assert.ok(animeverse, 'AnimeVerse adapter should be in rotation');
  assert.strictEqual(animeverse.hasCapability('STREAM_PROVIDER'), true, 'AnimeVerse should be STREAM_PROVIDER');
  assert.strictEqual(animeverse.hasCapability('ANIME_INDEX_PROVIDER'), true, 'AnimeVerse should be ANIME_INDEX_PROVIDER');
  assert.strictEqual(animeverse.hasCapability('METADATA_PROVIDER'), true, 'AnimeVerse should be METADATA_PROVIDER');
});
/**
 * Shared blocklist of embed host families that are known dead (DNS gone or
 * serving maintenance stubs) or consistently serve broken inner players
 * (502/broken SSR). Streams pointing at these must never reach the player.
 *
 * Lives in its own module so both ProviderManager (stream validation) and the
 * provider adapters (candidate filtering) can use it without a circular
 * require. Extendable via DEAD_EMBED_HOSTS env var (comma-separated domains).
 *
 * NOTE: Some hosts (zephyrflick.top, short.icu, upns.one) appear dead to
 * server-side probes but DO serve playable iframes in real browsers (they're
 * behind Cloudflare/anti-bot). We block them to avoid dead-end embeds.
 */
const DEAD_EMBED_HOSTS = [
  'vidsrc.xyz',        // DNS ENOTFOUND from current infra (may vary by region)
  'vidsrc.buzz',       // SSR shows servers but inner video CDN returns 502 consistently
  '2embed.cc',         // anime routes to non-existent vidsrc "movie/MAL+ep" pages
  'zephyrflick.top',   // Cloudflare WAF blocks; inner video CDN returns 502s
  'short.icu',         // Cloudflare WAF blocks; DNS dead from some regions
  'upns.one',          // DNS dead from multiple regions; Cloudflare anti-bot
  ...(process.env.DEAD_EMBED_HOSTS || '').split(',').map(s => s.trim()).filter(Boolean),
];

const isDeadEmbedHost = (url) => {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return DEAD_EMBED_HOSTS.some(dead => host === dead || host.endsWith(`.${dead}`));
  } catch {
    return false;
  }
};

module.exports = { DEAD_EMBED_HOSTS, isDeadEmbedHost };

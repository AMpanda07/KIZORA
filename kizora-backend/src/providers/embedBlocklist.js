/**
 * Shared blocklist of embed host families that are known dead (DNS gone or
 * serving maintenance stubs) or consistently serve broken inner players
 * (502/broken SSR). Streams pointing at these must never reach the player.
 *
 * Lives in its own module so both ProviderManager (stream validation) and the
 * provider adapters (candidate filtering) can use it without a circular
 * require. Extendable via DEAD_EMBED_HOSTS env var (comma-separated domains).
 *
 * NOTE: vidsrc.buzz (VidSrc TV) and 2embed.cc are NOT blocklisted anymore.
 * They serve playable embeds in real browsers (they bot-wall datacenter IPs),
 * so they are probe-gated per-episode instead: vidsrc.buzz via its SSR
 * `"ssr":{"status":"ok","servers":[...]}` metadata (EmbedAnimeAdapter.probeVidsrc),
 * 2embed.cc via its inner-player check (probeMalProvider). The frontend
 * additionally auto-hops to the next server when an embed never loads.
 *
 * NOTE: Some hosts (zephyrflick.top, short.icu, upns.one) appear dead to
 * server-side probes but DO serve playable iframes in real browsers (they're
 * behind Cloudflare/anti-bot). We block them to avoid dead-end embeds.
 */
const DEAD_EMBED_HOSTS = [
  'vidsrc.xyz',        // DNS ENOTFOUND from current infra (may vary by region)
  'zephyrflick.top',   // Cloudflare WAF blocks; inner video CDN returns 502s
  'short.icu',         // Cloudflare WAF blocks; DNS dead from some regions
  'upns.one',          // DNS dead from multiple regions; Cloudflare anti-bot
  'kissanime-rp.com',  // DNS dead (ERR_NAME_NOT_RESOLVED)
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

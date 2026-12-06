/**
 * KIZORA Player & Streaming Configuration Notes
 * 
 * One Piece (MAL ID 21) Episode Streaming & HLS Delivery Specification:
 * - Master playlist (HLS / m3u8): https://hls.dramahot.top/p/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/master.m3u8?v=fec1995a77
 * - Subtitles (VTT): https://hls.dramahot.top/v/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/subs/6e4a0p3k8ehe9eee.vtt
 * - Edge failover CDN hosts:
 *   - https://hls1.drama1.cfd
 *   - https://hls.dramahot.top
 * - Player engine: JW Player (default skin) with custom HLS.js integration
 * - Features: Auto-skip intro (31s-111s) / outro (1376s-1447s), Accent color #35d5bf
 */

export const ONE_PIECE_DEMO_STREAM = {
  animeId: "21",
  title: "One Piece",
  episodeNumber: 1,
  type: "hls",
  isIframe: false,
  url: "https://hls.dramahot.top/p/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/master.m3u8?v=fec1995a77",
  subtitles: "https://hls.dramahot.top/v/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/subs/6e4a0p3k8ehe9eee.vtt",
  intro: { start: 31, end: 111 },
  outro: { start: 1376, end: 1447 },
  sources: [
    { quality: '1080p (DramaHot Edge)', url: 'https://hls.dramahot.top/p/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/master.m3u8?v=fec1995a77', isM3U8: true },
    { quality: '1080p (Drama1 Failover)', url: 'https://hls1.drama1.cfd/p/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/master.m3u8?v=fec1995a77', isM3U8: true }
  ],
  servers: [
    { id: 'dramahot', name: 'DramaHot HD', url: 'https://hls.dramahot.top/p/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/master.m3u8?v=fec1995a77' },
    { id: 'drama1', name: 'Drama1 Failover', url: 'https://hls1.drama1.cfd/p/scxqicy/ta9t4m1bhw/cm72fkvbpx/09qmw7k6mi5nzd/master.m3u8?v=fec1995a77' }
  ]
};

// Latest long-form YouTube videos for léosol.com (no Shorts).
//   GET /api/videos -> { videos: [{ id, title, published }] }
// Uses the channel's "videos only" uploads playlist (UULF…), which YouTube keeps
// separate from Shorts (UUSH…), so a new long-form upload shows up on the site by itself.
// Optional env: YT_CHANNEL_ID (UC…) to skip looking the channel up from its handle.
const HANDLES = ['@Leo_Sol8', '@L%C3%A9o_Sol8'];
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; leosol-site/1.0)', 'Accept-Language': 'en-US,en;q=0.9' };
let cachedChannel = process.env.YT_CHANNEL_ID || null;

async function channelId() {
  if (cachedChannel) return cachedChannel;
  for (const h of HANDLES) {
    try {
      const r = await fetch(`https://www.youtube.com/${h}`, { headers: UA });
      if (!r.ok) continue;
      const html = await r.text();
      const m = html.match(/"externalId":"(UC[\w-]{22})"/) || html.match(/channel\/(UC[\w-]{22})/);
      if (m) return (cachedChannel = m[1]);
    } catch (e) { /* try next handle */ }
  }
  throw new Error('channel not found');
}

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function parseFeed(xml) {
  const out = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const id = (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1];
    const title = decode((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const published = (e.match(/<published>([^<]+)<\/published>/) || [])[1] || '';
    const link = (e.match(/<link rel="alternate" href="([^"]+)"/) || [])[1] || '';
    if (id && !link.includes('/shorts/')) out.push({ id, title, published });
  }
  return out;
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const uc = await channelId();
    let r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${uc.slice(2)}`, { headers: UA });
    if (!r.ok) r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${uc}`, { headers: UA });
    if (!r.ok) throw new Error(`feed ${r.status}`);
    const videos = parseFeed(await r.text()).slice(0, 6);
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    res.statusCode = 200;
    res.end(JSON.stringify({ videos }));
  } catch (e) {
    console.error('videos:', e.message);
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    res.statusCode = 200; // the page just hides the section
    res.end(JSON.stringify({ videos: [] }));
  }
};

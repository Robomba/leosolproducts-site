// léosol.com demo funnel.
//   GET  /api/demo?slug=xyz          -> { live, title, blurb }   (no file path)
//   POST /api/demo {email, slug, news} -> saves the email, emails the demo link, returns { ok, title, url }
//
// Env vars (Vercel project settings):
//   SUPABASE_URL, SUPABASE_KEY   where emails are saved (table leosol_demo_signups, insert-only for this key)
//   RESEND_API_KEY               optional: when set, the demo link is also emailed
//   DEMO_FROM_EMAIL              optional: sender, e.g. "Léo Sol <demos@xn--losol-bsa.com>"
const DEMOS = require('./_demos.js');

const SITE = 'https://xn--losol-bsa.com';
const EMAIL_RE = /^[^\s@<>()",;:]{1,64}@[^\s@<>()",;:]{1,190}\.[a-z]{2,24}$/i;

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function findDemo(slug) {
  if (typeof slug !== 'string') return null;
  const key = slug.toLowerCase().trim();
  if (!/^[a-z0-9-]{1,40}$/.test(key)) return null;
  const d = Object.prototype.hasOwnProperty.call(DEMOS, key) ? DEMOS[key] : null;
  if (!d || !d.live) return null;
  const tracks = Array.isArray(d.tracks) && d.tracks.length ? d.tracks : [{ title: d.title, file: d.file }];
  return { key, ...d, tracks };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 4096) throw new Error('too large'); }
  return JSON.parse(raw || '{}');
}

// Returns 'new', 'repeat', or throws.
async function saveSignup(email, slug, news, req) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_KEY;
  if (!url || !key) throw new Error('storage not configured');
  const r = await fetch(`${url}/rest/v1/leosol_demo_signups`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      email,
      demo: slug,
      wants_news: !!news,
      source: String(req.headers['referer'] || '').slice(0, 300) || null,
    }),
  });
  if (r.status === 201 || r.status === 204) return 'new';
  if (r.status === 409) return 'repeat'; // same email already asked for this demo
  throw new Error(`storage error ${r.status}`);
}

async function sendDemoEmail(email, demo) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const from = process.env.DEMO_FROM_EMAIL || 'Léo Sol <demos@xn--losol-bsa.com>';
  const link = `${SITE}/demo/${demo.key}?listen=1`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<div style="font-family:Georgia,serif;color:#2B3032;max-width:480px;margin:0 auto;padding:24px">
<p style="font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:#507070">Léo Sol · demo</p>
<h1 style="font-weight:400;font-style:italic;font-size:32px;margin:0 0 12px">${esc(demo.title)}</h1>
<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">Here's the demo you asked for.</p>
${demo.tracks.map((t) => `<p><a href="${SITE}${t.file}" style="display:inline-block;background:#2B3032;color:#F2EEE7;text-decoration:none;border-radius:100px;padding:12px 24px;font-family:Arial,sans-serif;font-size:14px">${esc(t.title)}</a></p>`).join('')}
<p style="font-family:Arial,sans-serif;font-size:13px;color:#5f7b7a">Or open it on the site: <a href="${link}" style="color:#507070">${link}</a></p>
<p style="font-family:Arial,sans-serif;font-size:13px;color:#5f7b7a">Léo Sol · <a href="${SITE}" style="color:#507070">léosol.com</a></p></div>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `Your Léo Sol demo: ${demo.title}`,
      html,
      text: `Here's the demo you asked for: ${demo.title}\n\n${demo.tracks.map((t) => `${t.title}: ${SITE}${t.file}`).join('\n')}\n\nLéo Sol · léosol.com`,
    }),
  });
  if (!r.ok) throw new Error(`email error ${r.status}`);
  return true;
}

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const d = findDemo((req.query && req.query.slug) || new URL(req.url, SITE).searchParams.get('slug'));
      if (!d) return json(res, 404, { live: false });
      return json(res, 200, { live: true, title: d.title, blurb: d.blurb || '', count: d.tracks.length });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return json(res, 405, { error: 'method' }); }

    let body;
    try { body = await readBody(req); } catch { return json(res, 400, { error: 'bad_request' }); }
    if (body.website) return json(res, 200, { ok: true }); // honeypot: bots fill hidden fields

    const demo = findDemo(body.slug);
    if (!demo) return json(res, 404, { error: 'unknown_demo' });
    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return json(res, 400, { error: 'bad_email' });

    const status = await saveSignup(email, demo.key, body.news, req);
    let emailed = false;
    if (status === 'new') {
      try { emailed = await sendDemoEmail(email, demo); } catch (e) { console.error(e.message); }
    }
    return json(res, 200, { ok: true, title: demo.title, tracks: demo.tracks.map((t) => ({ title: t.title, url: t.file })), emailed, repeat: status === 'repeat' });
  } catch (e) {
    console.error('demo handler:', e.message);
    return json(res, 500, { error: 'server' });
  }
};

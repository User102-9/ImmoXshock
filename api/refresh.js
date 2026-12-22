// api/refresh.js
// Vercel serverless function: validates and refreshes a .ROBLOSECURITY cookie.
// Repo layout:
//   index.html          <- your site (from the canvas)
//   api/refresh.js      <- this file
// Deploy: push to GitHub, then import the repo on vercel.com (or drag the folder).

export default async function handler(req, res) {
  // CORS not needed: the page calls it same-origin. Keep it locked down.
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST only' });
  }

  const { cookie } = req.body || {};
  if (!cookie || typeof cookie !== 'string' || !cookie.startsWith('_|WARNING')) {
    return res.status(400).json({ error: 'Invalid cookie format' });
  }

  try {
    const r = await fetch('https://auth.roblox.com/v2/userinfo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        '.ROBLOSECURITY': cookie
      }
    });

    // Roblox rotates sessions: capture the new cookie if one is sent back
    const setCookies = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
    const rotated = setCookies
      .map((c) => c.split(';')[0])
      .find((c) => c.startsWith('.ROBLOSECURITY='));

    if (r.status === 401) {
      return res.status(401).json({ valid: false });
    }

    const data = await r.json().catch(() => ({}));
    res.status(r.status).json({
      valid: r.ok,
      name: data.name,
      id: data.id,
      newCookie: rotated ? decodeURIComponent(rotated.split('=')[1]) : null,
      error: r.ok ? null : 'Roblox returned HTTP ' + r.status
    });
  } catch (e) {
    res.status(502).json({ error: 'Could not reach Roblox: ' + e.message });
  }
}

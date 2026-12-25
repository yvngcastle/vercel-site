function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function redisGet(key) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const resp = await fetch(`${url.replace(/\/+$/, "")}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) return null;
  const json = await resp.json();
  if (!json?.result) return null;
  try {
    return JSON.parse(json.result);
  } catch {
    return null;
  }
}

function decodeStateless(slug) {
  if (!slug.startsWith("s_")) return null;
  try {
    const raw = Buffer.from(slug.slice(2), "base64url").toString("utf8");
    const parsed = JSON.parse(raw);
    if (!parsed?.v || (!parsed.v.startsWith("https://") && !parsed.v.startsWith("http://"))) {
      return null;
    }
    return {
      title: String(parsed.t || "CLIPR Highlight").slice(0, 100),
      game: String(parsed.g || "").slice(0, 60),
      video_url: String(parsed.v),
    };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const user = String(req.query.u || "player").replace(/[^a-zA-Z0-9_-]/g, "");
  const slug = String(req.query.s || "");
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "clipr.lol";
  const baseUrl = (process.env.BASE_URL || `${proto}://${host}`).replace(/\/+$/, "");
  const downloadUrl = process.env.DOWNLOAD_URL || `${baseUrl}/download`;

  const clip = decodeStateless(slug) || (await redisGet(`clip:${user.toLowerCase()}/${slug}`));
  if (!clip) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(404).send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>Clip not found — CLIPR</title>
<style>body{margin:0;font-family:Inter,Segoe UI,sans-serif;background:#18181a;color:#f3f3f5;display:flex;align-items:center;justify-content:center;height:100vh}.box{background:#222225;border:1px solid #34343a;border-radius:12px;padding:30px 36px;text-align:center}a{color:#4c82f7}</style>
</head><body><div class="box"><h2>Clip not found</h2><p style="color:#a6a6b0">This link may have expired.</p><p><a href="${esc(baseUrl)}">Go to CLIPR</a></p></div></body></html>`);
  }

  const pageUrl = `${baseUrl}/@${user}/${slug}`;
  const title = `${clip.title} — @${user}`;
  const desc = clip.game
    ? `Clipped ${clip.game} with CLIPR · Download free at clipr.lol`
    : `Clipped with CLIPR · Download free at clipr.lol`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  return res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="theme-color" content="#d8ff1e" />
  <meta property="og:site_name" content="CLIPR · Download at clipr.lol" />
  <meta property="og:type" content="video.other" />
  <meta property="og:url" content="${esc(pageUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:video" content="${esc(clip.video_url)}" />
  <meta property="og:video:secure_url" content="${esc(clip.video_url)}" />
  <meta property="og:video:type" content="video/mp4" />
  <meta property="og:video:width" content="1920" />
  <meta property="og:video:height" content="1080" />
  <meta name="twitter:card" content="player" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:player:stream" content="${esc(clip.video_url)}" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Inter", "Segoe UI", system-ui, sans-serif; background: #18181a; color: #f3f3f5; min-height: 100vh; display: flex; flex-direction: column; }
    header { display: flex; align-items: center; justify-content: space-between; padding: 14px 24px; background: #222225; border-bottom: 1px solid #34343a; }
    .brand { display: inline-flex; align-items: center; gap: 10px; color: #f3f3f5; text-decoration: none; font-weight: 800; letter-spacing: 0.05em; }
    .brand img { width: 28px; height: 28px; border-radius: 7px; }
    .btn { background: #4c82f7; color: #fff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 9px 16px; border-radius: 8px; }
    .btn:hover { background: #3b72e6; }
    main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 28px 18px; }
    .card { width: min(940px, 100%); background: #222225; border: 1px solid #34343a; border-radius: 14px; overflow: hidden; }
    video { width: 100%; max-height: 68vh; display: block; background: #0e0e10; }
    .meta { padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
    .sub { color: #a6a6b0; font-size: 13px; margin-top: 3px; }
    footer { padding: 14px 24px; text-align: center; color: #797984; font-size: 12px; border-top: 1px solid #34343a; }
    footer a { color: #a6a6b0; }
  </style>
</head>
<body>
  <header>
    <a class="brand" href="/"><img src="/logo.png" alt="CLIPR" />CLIPR</a>
    <a class="btn" href="${esc(downloadUrl)}">Download CLIPR</a>
  </header>
  <main>
    <div class="card">
      <video src="${esc(clip.video_url)}" controls autoplay playsinline></video>
      <div class="meta">
        <div>
          <h1 style="font-size:18px;font-weight:750;">${esc(clip.title)}</h1>
          <div class="sub">@${esc(user)}${clip.game ? ` · ${esc(clip.game)}` : ""}</div>
        </div>
        <a class="btn" href="${esc(downloadUrl)}">Get CLIPR Free</a>
      </div>
    </div>
  </main>
  <footer>Clipped with <a href="${esc(baseUrl)}">CLIPR</a> · Free instant replay app for Windows</footer>
</body>
</html>`);
}

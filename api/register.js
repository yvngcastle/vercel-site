import crypto from "node:crypto";

function cleanSlug(s, maxLen = 36) {
  return (
    String(s || "clip")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, maxLen) || "clip"
  );
}

function isAllowedVideoUrl(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

async function redisSet(key, value) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return false;

  const resp = await fetch(`${url.replace(/\/+$/, "")}/set/${encodeURIComponent(key)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "text/plain",
    },
    body: JSON.stringify(value),
  });
  return resp.ok;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const requiredToken = process.env.UPLOAD_TOKEN;
  if (requiredToken && req.headers.authorization !== `Bearer ${requiredToken}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const videoUrl = String(body.video_url || "").trim();
  if (!isAllowedVideoUrl(videoUrl)) {
    return res.status(400).json({ error: "Missing or invalid video_url" });
  }

  const username = cleanSlug(body.username || "player", 32);
  const title = String(body.title || "CLIPR Highlight").slice(0, 100);
  const game = String(body.game || "").slice(0, 60);

  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "clipr.lol";
  const baseUrl = (process.env.BASE_URL || `${proto}://${host}`).replace(/\/+$/, "");

  const shortId = crypto.randomBytes(4).toString("hex");
  const slug = `${cleanSlug(title, 28)}-${shortId}`;
  const record = { username, slug, title, game, video_url: videoUrl, created_at: new Date().toISOString() };

  // Store in Upstash Redis if configured; otherwise fall back to a zero-DB base64url slug
  // so clipr.lol/@username/<clip> embeds work immediately with ZERO database setup.
  const stored = await redisSet(`clip:${username}/${slug}`, record);
  if (stored) {
    return res.status(200).json({
      url: `${baseUrl}/@${username}/${slug}`,
      video_url: videoUrl,
      storage: "redis",
    });
  }

  const packed = Buffer.from(JSON.stringify({ t: title, g: game, v: videoUrl }), "utf8").toString("base64url");
  return res.status(200).json({
    url: `${baseUrl}/@${username}/s_${packed}`,
    video_url: videoUrl,
    storage: "stateless",
  });
}

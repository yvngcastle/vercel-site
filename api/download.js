export default function handler(req, res) {
  const target = process.env.DOWNLOAD_URL || "https://github.com/yvngcastle/vercel-site/releases/download/release/CLIPR_0.1.0_x64-setup.exe";
  res.writeHead(302, { Location: target });
  res.end();
}

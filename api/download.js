export default function handler(req, res) {
  const target = process.env.DOWNLOAD_URL || "https://github.com";
  res.writeHead(302, { Location: target });
  res.end();
}

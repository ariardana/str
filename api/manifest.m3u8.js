const HEADERS = {
  "Referer": "https://www.rtbgo.bn/",
  "User-Agent": "RTBGo/2.0.21 (Linux;Android 15.0.0;) ExoPlayerLib/2.19.1",
  "x-dtv-key": "21X83_SECURE_PLAY",
  "x-core": "shield_hls"
};

const BASE_URL = "https://d1211whpimeups.cloudfront.net/smil:rtbgo/";

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  const targetUrl = BASE_URL + "chunklist_b4096000_slENG.m3u8";
  try {
    const response = await fetch(targetUrl, { headers: HEADERS });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    let text = await response.text();
    const lines = text.split("\n");
    const newLines = lines.map((line) => {
      const stripped = line.trim();
      if (stripped && !stripped.startsWith("#") && !stripped.startsWith("//")) {
        const fullUrl = new URL(stripped, targetUrl).href;
        const encoded = encodeURIComponent(fullUrl);
        return `/fetch?url=${encoded}`;
      }
      return line;
    });
    res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
    res.status(200).send(newLines.join("\n"));
  } catch (e) {
    res.status(502).send(`Gagal mengambil manifest dari server: ${e.message}`);
  }
}

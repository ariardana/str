import { Readable } from "node:stream";

const HEADERS = {
  "Referer": "https://www.rtbgo.bn/",
  "User-Agent": "RTBGo/2.0.21 (Linux;Android 15.0.0;) ExoPlayerLib/2.19.1",
  "x-dtv-key": "21X83_SECURE_PLAY",
  "x-core": "shield_hls"
};

const ALLOWED_DOMAINS = ["d1211whpimeups.cloudfront.net", "www.rtbgo.bn"];

function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    return ALLOWED_DOMAINS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  const { url } = req.query;
  if (!url) {
    res.status(400).send("Parameter url hilang");
    return;
  }
  const decodedUrl = decodeURIComponent(url);
  if (!isSafeUrl(decodedUrl)) {
    res.status(403).send("Forbidden: Domain tidak diizinkan");
    return;
  }

  try {
    const response = await fetch(decodedUrl, { headers: HEADERS });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") || "";
    const isPlaylist = contentType.includes("mpegurl");

    if (isPlaylist) {
      let text = await response.text();
      const lines = text.split("\n");
      const newLines = lines.map((line) => {
        const stripped = line.trim();
        if (stripped && !stripped.startsWith("#") && !stripped.startsWith("//")) {
          const fullUrl = new URL(stripped, decodedUrl).href;
          const encoded = encodeURIComponent(fullUrl);
          return `/fetch?url=${encoded}`;
        }
        return line;
      });
      res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
      res.status(response.status).send(newLines.join("\n"));
    } else {
      // Stream segmen biner
      res.setHeader("Content-Type", contentType);
      res.status(response.status);
      if (response.body) {
        const nodeStream = Readable.fromWeb(response.body);
        nodeStream.pipe(res);
        // Tunggu stream selesai agar fungsi tidak berhenti prematur
        await new Promise((resolve, reject) => {
          nodeStream.on("error", reject);
          nodeStream.on("end", resolve);
          res.on("close", resolve);
        });
      } else {
        res.end();
      }
    }
  } catch (e) {
    res.status(502).send(`Gagal mengambil segmen video: ${e.message}`);
  }
}

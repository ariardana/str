const CUSTOM_HEADERS = {
  "x-dtv-key": "21X83_SECURE_PLAY",
  "x-core": "shield_hls",
  "User-Agent": "RTBGo/2.0.21 (Linux;Android 15.0.0;) ExoPlayerLib/2.19.1",
  "Referer": "https://www.rtbgo.bn/"
};

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Hanya modifikasi request ke domain yang memerlukan header
  if (url.hostname.includes("cloudfront.net")) {
    const modifiedHeaders = new Headers(event.request.headers);
    // Tambahkan header khusus
    for (const [key, value] of Object.entries(CUSTOM_HEADERS)) {
      modifiedHeaders.set(key, value);
    }

    const modifiedRequest = new Request(event.request, {
      headers: modifiedHeaders
    });

    event.respondWith(fetch(modifiedRequest));
  }
  // Request lain diteruskan apa adanya
});

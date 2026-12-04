// Offline cache for the AI Text Detector. Bump VERSION whenever any file changes.
const VERSION = "aidet-v1";
const FONTS = "aidet-fonts";
const FILES = [
  "./", "index.html", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  "lib/jszip.min.js", "lib/pdf.min.js", "lib/pdf.worker.min.js",
  "lib/tesseract/tesseract.min.js", "lib/tesseract/worker.min.js",
  "lib/tesseract/tesseract-core-lstm.wasm.js", "lib/tesseract/tesseract-core-simd-lstm.wasm.js",
  "lib/tessdata/eng.traineddata.gz", "lib/tessdata/ara.traineddata.gz", "lib/tessdata/deu.traineddata.gz"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Google Fonts: serve from cache, refresh in the background when online.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;

  // Own files: cache first, so the app opens instantly and works offline.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() =>
      req.mode === "navigate" ? caches.match("index.html") : Response.error()))
  );
});

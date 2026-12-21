const CACHE_NAME = "clinical-tools-auto";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map((url) =>
          fetch(url, { cache: "no-cache" }).then((res) => {
            if (res && res.status === 200 && res.type === "basic" && !res.redirected) {
              return cache.put(url, res);
            }
          })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const reqUrl = new URL(request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(handleFetch(request, reqUrl));
});

async function handleFetch(request, reqUrl) {
  const cache = await caches.open(CACHE_NAME);

  // Safari対策: navigationリクエストをそのままfetchし、リダイレクト応答はキャッシュしない
  const networkPromise = fetch(request).then((res) => {
    if (res && res.status === 200 && res.type === "basic" && !res.redirected) {
      cache.put(request, res.clone()).catch(() => {});
    }
    return res;
  });

  const cached =
    (await cache.match(request, { ignoreSearch: true })) ||
    (request.mode === "navigate" && reqUrl.pathname.endsWith("/")
      ? await cache.match("./index.html")
      : undefined);

  if (!cached) {
    try {
      return await networkPromise;
    } catch (err) {
      return new Response("オフラインのため表示できません。オンライン環境で一度開いてください。", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  }

  // オンライン時は最新版を優先し、オフラインや3秒超の遅延時のみキャッシュを返す
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
  const netRes = await Promise.race([networkPromise.catch(() => null), timeout]);
  return netRes || cached;
}

// Single service-worker registrar. Never registers in dev, iframes, or Lovable previews.
const SW = "/sw.js";

export function shouldRefuseServiceWorker({ production, framed, hostname, search }: { production: boolean; framed: boolean; hostname: string; search: string }): boolean {
  if (!production || framed) return true;
  const h = hostname.toLowerCase();
  const label = h.split(".")[0] ?? "";
  const lovableHost = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some((d) => h.endsWith(d));
  if (lovableHost && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label)) return true;
  if (lovableHost && /^project--.+-dev$/.test(label)) return true;
  for (const d of ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"]) {
    if (h === d || h.endsWith("." + d)) return true;
  }
  if (new URLSearchParams(search).get("sw") === "off") return true;
  return false;
}

export async function setupServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  let framed = true;
  try { framed = window.self !== window.top; } catch { /* Refuse inaccessible frames. */ }
  if (shouldRefuseServiceWorker({ production: import.meta.env.PROD, framed, hostname: window.location.hostname, search: window.location.search })) {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.filter((r) => r.active?.scriptURL.endsWith(SW) || r.installing?.scriptURL.endsWith(SW) || r.waiting?.scriptURL.endsWith(SW)).map((r) => r.unregister()));
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register(SW, { scope: "/" });
    await navigator.serviceWorker.ready;
    // SSR has no index.html fallback. Save the current page in Workbox's navigation cache.
    try {
      if (!window.location.pathname.startsWith("/~oauth")) {
        const cache = await caches.open(`workbox-runtime-${registration.scope}`);
        if (!(await cache.match(window.location.pathname))) await cache.add(window.location.pathname);
      }
    } catch { /* Offline or restricted storage: keep local features available. */ }
  } catch { /* Installation may be unavailable in this browser. */ }
}

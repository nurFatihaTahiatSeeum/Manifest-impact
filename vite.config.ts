// @lovable.dev/vite-tanstack-config already includes TanStack devtools, tanstackStart, viteReact,
// tailwindcss, tsConfigPaths, nitro, env injection, @ alias — do NOT add them manually.
// Never set ssr.external/resolve.external or add compression.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    plugins: [
      VitePWA({
        outDir: "dist/client",
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        filename: "sw.js",
        manifest: false,
        workbox: {
          globPatterns: ["**/*.{js,css,png,ico,svg,woff,woff2,webmanifest}"],
          navigateFallback: null,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) => request.mode === "navigate" && !url.pathname.startsWith("/~oauth"),
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 3 },
            },
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/.+-[\w-]{8,}\.[\w]+$/.test(url.pathname),
              handler: "CacheFirst",
              options: { cacheName: "impact-assets", expiration: { maxEntries: 200 } },
            },
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/__l5e/assets-v1/"),
              handler: "StaleWhileRevalidate",
              options: { cacheName: "impact-media", expiration: { maxEntries: 100 } },
            },
            {
              urlPattern: ({ url }) => /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname),
              handler: "StaleWhileRevalidate",
              options: { cacheName: "impact-fonts" },
            },
          ],
        },
      }),
    ],
  },
});

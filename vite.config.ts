import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mcpPlugin(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["pwa-icon-192.png", "pwa-icon-512.png"],
      devOptions: {
        enabled: false,
      },
      workbox: {
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Low-bandwidth: keep the precached app shell small. Heavy, rarely used
        // bundles (PDF engine + fonts, screenshot lib, chart engine) are cached
        // on first real use instead of being downloaded on every install.
        globIgnores: [
          "**/pdfmake-*.js",
          "**/vfs_fonts-*.js",
          "**/html2canvas*.js",
          "**/generateCategoricalChart-*.js",
          "**/Reports-*.js",
          "**/pdf-*.js",
        ],
        maximumFileSizeToCacheInBytes: 1.5 * 1024 * 1024,
        // Inject our push notification handler into the generated service worker.
        // push-texts.js must load first: push-handler.js uses its copy resolver.
        importScripts: ["push-texts.js", "push-handler.js"],
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/v1\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "api-cache",
              expiration: { maxEntries: 50, maxAgeSeconds: 300 },
              networkTimeoutSeconds: 5,
            },
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "storage-cache",
              expiration: { maxEntries: 100, maxAgeSeconds: 86400 },
            },
          },
          {
            // Heavy lazy chunks excluded from precache: fetch once, then serve
            // from cache on slow networks.
            urlPattern: /\/assets\/(pdfmake|vfs_fonts|pdf|html2canvas|generateCategoricalChart|Reports)-[^/]+\.js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "heavy-chunks",
              expiration: { maxEntries: 12, maxAgeSeconds: 30 * 86400 },
            },
          },
        ],
      },
      manifest: {
        name: "TransplantCare",
        short_name: "TransplantCare",
        description: "Transplantatsiya bemorlarini kuzatish tizimi",
        theme_color: "#0f766e",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          { src: "/pwa-icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/pwa-icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/pwa-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    dedupe: ["react", "react-dom", "react/jsx-runtime", "@tanstack/react-query"],
    alias: [
      {
        find: "@",
        replacement: path.resolve(__dirname, "./src"),
      },
    ],
  },
  build: {
    sourcemap: false,
    minify: "esbuild",
    cssCodeSplit: true,
    reportCompressedSize: true,
    target: "es2020",
    rollupOptions: {
      output: {
        // No manualChunks for `charts`. Forcing recharts into a manual chunk
        // makes Rollup hoist its CJS-interop helper there, which then leaks
        // into every other vendor chunk (entry/ui/query/supabase) as a
        // static import — and ends up modulepreloaded on the login page.
        // Letting Rollup split per dynamic-import boundary keeps recharts
        // strictly inside the lazy routes that actually use it.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/]node_modules[\\/]@supabase[\\/]/.test(id)) return "supabase";
          if (/[\\/]node_modules[\\/]@tanstack[\\/]react-query[\\/]/.test(id)) return "query";
          return undefined;
        },
      },
    },
  },
}));

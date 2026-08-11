// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // Off. Nitro's job is to emit a Cloudflare Worker; this app is a Tauri desktop
  // bundle with no server behind it. Leaving it on also breaks prerender, whose
  // preview server looks for dist/server/server.js while nitro writes .output/.
  nitro: false,

  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },

    // The desktop build is the reason this block exists. Tauri loads
    // `.output/public` off disk with no server behind it, so every route has to
    // already be an HTML file. Without this the build still succeeds — nitro
    // emits a Cloudflare Worker and `.output/public` holds only assets — and the
    // .dmg opens a blank window. `tools/check-static-build.py` is the guard.
    prerender: {
      enabled: true,
      autoStaticPathsDiscovery: true,
      crawlLinks: true,
      failOnError: true,
    },

    // No SPA shell. Its mask path is `/`, so enabling it consumes the home route
    // and writes it to _shell.html — leaving no index.html for Tauri to boot
    // from. Every route here is static and prerendered, so the fallback earns
    // nothing and costs the entry point.
  },
});

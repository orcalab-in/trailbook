import type { Config } from "@react-router/dev/config";

export default {
  // Server-side rendering is on by default; Trailbook relies on it for fast
  // first paint on mobile connections. Revisit if a milestone needs SPA mode.
  ssr: true,
  // Opt into v8 behavior now (see DECISIONS.md) so the eventual v7 -> v8
  // upgrade, once Node 22.22+ is a safe baseline, is a no-op.
  future: {
    v8_middleware: true,
    v8_splitRouteModules: true,
    v8_viteEnvironmentApi: true,
    v8_passThroughRequests: true,
    v8_trailingSlashAwareDataRequests: true,
  },
} satisfies Config;

// Test control, not a gate fixture: the rendered-slice server build. Same
// sources as vite.config.mjs, built for Node with withSliceCss, so the bundle
// records its stylesheets instead of injecting them.
import { defineConfig } from "vite";
import { withSliceCss } from "@ferryrsvp/vite-config/slice";

export default withSliceCss(
  defineConfig({
    build: {
      ssr: "src/a.ts",
      outDir: "build/server",
      emptyOutDir: true,
      target: "node22",
      rollupOptions: { output: { entryFileNames: "server.mjs", format: "es" } },
    },
    ssr: { target: "node", noExternal: true },
  }),
  { name: "slice-css" },
);

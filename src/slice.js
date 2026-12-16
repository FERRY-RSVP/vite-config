import { defineConfig, version as viteVersion } from "vite";
import {
  manifest, createExternalMatcher, apiDefines, resolveEnvironment,
} from "@ferryrsvp/runtime-manifest";
import checker from "vite-plugin-checker";
import postcssCustomMedia from "postcss-custom-media";
import { assertViteVersion } from "./assert-vite.js";
import { sliceCssPlugin } from "./slice-css.js";

export function defineSliceConfig({
  name, srcFiles, srcPrefix = "",
  apiDefines: withApiDefines = true, tsconfigPath = "./tsconfig.json",
}) {
  assertViteVersion(viteVersion);
  const isExternal = createExternalMatcher(manifest);
  const outDir = `build/${name}`;
  const productionConfig = () => ({
    ...(withApiDefines
      ? { define: apiDefines(resolveEnvironment(process.env)) } : {}),
    // Breakpoints are @custom-media (web-ux's breakpoints.css, pulled in with a
    // CSS @import); resolved to plain media queries at build time.
    css: { postcss: { plugins: [postcssCustomMedia()] } },
    build: {
      outDir, emptyOutDir: true,
      lib: {
        entry: srcFiles.map((file) => `${srcPrefix}${file}`),
        formats: ["es"],
        fileName: (_, entryName) => `${entryName}.mjs`,
      },
      rollupOptions: { external: isExternal },
    },
    plugins: [
      sliceCssPlugin({ name }),
      checker({ typescript: { tsconfigPath } }),
    ],
  });
  return defineConfig(({ mode }) =>
    mode === "production" ? productionConfig() : {});
}

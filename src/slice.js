import { defineConfig, mergeConfig, version as viteVersion } from "vite";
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

/**
 * Applies a slice's CSS handling to another Vite config, typically a rendered
 * slice's server (SSR) build: the same `import "./x.css"` rewrite and
 * @custom-media resolution as defineSliceConfig, so the server bundle records
 * exactly the stylesheets, keys and CSS the browser build injects. Read them
 * with sliceStyleTags() from "@ferryrsvp/vite-config/slice-css".
 *
 * `name` must be the slice's defineSliceConfig name: it is the key prefix.
 */
export function withSliceCss(config, { name }) {
  if (!name) throw new Error("withSliceCss: pass the slice's name");
  if (typeof config === "function") {
    throw new Error("withSliceCss: pass a config object, not a function");
  }
  return mergeConfig(config, {
    css: { postcss: { plugins: [postcssCustomMedia()] } },
    plugins: [sliceCssPlugin({ name })],
  });
}

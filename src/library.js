import { defineConfig, version as viteVersion } from "vite";
import {
  manifest, createExternalMatcher, apiDefines, resolveEnvironment,
} from "@ferryrsvp/runtime-manifest";
import { assertViteVersion } from "./assert-vite.js";

export function defineLibraryConfig({
  name, srcFiles, srcPrefix = "",
  apiDefines: withApiDefines = false,
  externals = "manifest", bundle = [],
  checker: withChecker = false, tsconfigPath = "./tsconfig.json",
}) {
  assertViteVersion(viteVersion);
  const outDir = `build/${name}`;

  // Externalise anything the import map already serves, EXCEPT ids listed in
  // `bundle`: those (and their subpath exports — the 404 fix) must bundle, not
  // leak out as bare imports the assets origin cannot resolve. rollup calls
  // external as (source, importer, isResolved); the wrapper forwards ...rest.
  const matchesManifest = createExternalMatcher(manifest);
  const isBundled = (id) =>
    bundle.some((pkg) => id === pkg || id.startsWith(`${pkg}/`));
  const external = (id, ...rest) =>
    !isBundled(id) && matchesManifest(id, ...rest);

  // vite-plugin-checker is an OPTIONAL peer dep: no v1 library installs it, so
  // it is imported lazily and ONLY when checker:true — a static import would
  // crash every checker-less consumer at config load.
  const productionConfig = async () => ({
    ...(withApiDefines
      ? { define: apiDefines(resolveEnvironment(process.env)) } : {}),
    build: {
      outDir, emptyOutDir: true,
      lib: {
        entry: srcFiles.map((file) => `${srcPrefix}${file}`),
        formats: ["es"],
        fileName: (_, entryName) => `${entryName}.mjs`,
      },
      ...(externals === "manifest"
        ? { rollupOptions: { external } } : {}),
    },
    ...(withChecker
      ? {
        plugins: [
          (await import("vite-plugin-checker")).default({
            typescript: { tsconfigPath },
          }),
        ],
      }
      : {}),
  });
  return defineConfig(({ mode }) =>
    mode === "production" ? productionConfig() : {});
}

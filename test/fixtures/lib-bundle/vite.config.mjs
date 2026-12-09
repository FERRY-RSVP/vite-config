import { fileURLToPath } from "node:url";
import { defineLibraryConfig } from "@ferryrsvp/vite-config/library";

const vendored = (file) =>
  fileURLToPath(new URL(`./vendor/fixture-core/${file}`, import.meta.url));

const factory = defineLibraryConfig({
  name: "lib-bundle",
  srcFiles: ["index.js"],
  srcPrefix: "src/",
  bundle: ["@ferryrsvp/fixture-core"],
});

// The core is vendored (not under node_modules, which is gitignored) so rollup
// can resolve and inline it. Subpath alias first so it is not shadowed.
export default async (env) => ({
  ...(await factory(env)),
  resolve: {
    alias: [
      { find: "@ferryrsvp/fixture-core/stored-sub", replacement: vendored("stored-sub.js") },
      { find: "@ferryrsvp/fixture-core", replacement: vendored("index.js") },
    ],
  },
});

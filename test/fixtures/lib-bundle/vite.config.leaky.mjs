import { defineLibraryConfig } from "@ferryrsvp/vite-config/library";

// Control for the invariant's sensitivity test: identical sources to
// lib-bundle but WITHOUT `bundle`, so the core and its subpath leak out as
// bare external imports. Output goes to build/lib-bundle-leaky.
export default defineLibraryConfig({
  name: "lib-bundle-leaky",
  srcFiles: ["index.js"],
  srcPrefix: "src/",
});

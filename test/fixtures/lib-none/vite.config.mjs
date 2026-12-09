import { defineLibraryConfig } from "@ferryrsvp/vite-config/library";

export default defineLibraryConfig({
  name: "lib-none",
  srcFiles: ["index.js"],
  srcPrefix: "src/",
  externals: "none",
});

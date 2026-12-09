import { defineLibraryConfig } from "@ferryrsvp/vite-config/library";

export default defineLibraryConfig({
  name: "lib-manifest-noapi",
  srcFiles: ["index.js"],
  srcPrefix: "src/",
});

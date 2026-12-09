import { defineLibraryConfig } from "@ferryrsvp/vite-config/library";

export default defineLibraryConfig({
  name: "lib-manifest-api",
  srcFiles: ["index.js"],
  srcPrefix: "src/",
  apiDefines: true,
});

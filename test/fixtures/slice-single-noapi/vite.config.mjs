import { defineSliceConfig } from "@ferryrsvp/vite-config/slice";

export default defineSliceConfig({
  name: "slice-single-noapi",
  srcFiles: ["index.tsx"],
  srcPrefix: "src/",
  apiDefines: false,
});

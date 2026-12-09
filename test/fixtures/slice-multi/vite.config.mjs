import { defineSliceConfig } from "@ferryrsvp/vite-config/slice";

export default defineSliceConfig({
  name: "slice-multi",
  srcFiles: ["src/a.tsx", "src/b.tsx"],
});

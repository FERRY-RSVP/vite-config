// Test control, not a gate fixture: a CSS module import must fail the build
// (its class map cannot survive being inlined as a string).
import { defineSliceConfig } from "@ferryrsvp/vite-config/slice";

export default defineSliceConfig({
  name: "slice-css-module",
  srcFiles: ["src/uses-module.ts"],
});

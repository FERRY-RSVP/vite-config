import { describe, expect, it } from "vitest";
import { defineSliceConfig } from "../src/slice.js";

const resolve = (options, mode = "production") =>
  defineSliceConfig(options)({ mode });

describe("defineSliceConfig", () => {
  const base = { name: "web-x", srcFiles: ["index.ts", "other.ts"] };

  it("derives outDir from the name", () => {
    expect(resolve(base).build.outDir).toBe("build/web-x");
  });

  it("passes entries through when srcPrefix is the default", () => {
    expect(resolve(base).build.lib.entry).toEqual(["index.ts", "other.ts"]);
  });

  it("prefixes entries with srcPrefix", () => {
    const cfg = resolve({ ...base, srcPrefix: "src/" });
    expect(cfg.build.lib.entry).toEqual(["src/index.ts", "src/other.ts"]);
  });

  it("emits es format with .mjs file names", () => {
    const { lib } = resolve(base).build;
    expect(lib.formats).toEqual(["es"]);
    expect(lib.fileName(null, "index")).toBe("index.mjs");
  });

  it("includes define by default", () => {
    expect(resolve(base).define).toBeTruthy();
  });

  it("omits define entirely when apiDefines is false", () => {
    expect(resolve({ ...base, apiDefines: false })).not.toHaveProperty("define");
  });

  it("registers the slice-css plugin and exactly one checker plugin", () => {
    const plugins = resolve(base).plugins.flat(Infinity);
    expect(plugins.filter((p) => p?.name?.includes("checker"))).toHaveLength(1);
    expect(plugins.map((p) => p?.name)).toContain("ferryrsvp:slice-css");
    expect(plugins).toHaveLength(2);
  });

  it("resolves custom media in slice CSS", () => {
    const { plugins } = resolve(base).css.postcss;
    expect(plugins.map((p) => p.postcssPlugin)).toEqual(["postcss-custom-media"]);
  });

  it("returns an empty config outside production", () => {
    expect(resolve(base, "test")).toEqual({});
  });
});

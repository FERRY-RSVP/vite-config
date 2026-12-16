// Rendered slices: the server bundle built with withSliceCss records the same
// stylesheets the browser build injects, and sliceStyleTags() renders them for
// the page <head>, so a pre-rendered page paints styled and the browser
// injector skips what is already there.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildFixture, fixtureRoot } from "./fixtures/_harness.mjs";
import { withSliceCss } from "../src/index.js";
import {
  clearSliceStyles, sliceStyles, sliceStyleTags, REGISTRY_KEY,
} from "../src/slice-css-tags.js";

const serverOut = join(fixtureRoot("slice-css"), "build", "server", "server.mjs");

describe("withSliceCss: server build records slice CSS", () => {
  beforeAll(() => buildFixture("slice-css", "vite.config.server.mjs"), 120_000);
  afterEach(() => clearSliceStyles());

  it("records each stylesheet once, keyed and ordered like the browser build", async () => {
    await import(pathToFileURL(serverOut).href);
    expect(sliceStyles().map((s) => s.key)).toEqual([
      "slice-css/src/shared.css",
      "slice-css/src/a.css",
    ]);
  });

  it("records CSS with @import and custom media resolved, as in the browser", () => {
    const js = readFileSync(serverOut, "utf8");
    expect(js).toContain(".slice-css-shared");
    expect(js).toMatch(/max-width:\s*1023\.98px|width\s*<=\s*1023\.98px/);
    expect(js).not.toContain("--bp-lg-down");
    expect(js).not.toContain("@import");
    expect(js).not.toContain(process.cwd());
  });

  it("renders <style data-slice-css> tags for the page head", async () => {
    await import(`${pathToFileURL(serverOut).href}?tags`);
    const tags = sliceStyleTags();
    // The CSS itself may contain "<" (range media queries), so match lazily.
    expect(tags).toMatch(
      /^<style data-slice-css="slice-css\/src\/shared\.css">.*?\.slice-css-shared.*?<\/style><style data-slice-css="slice-css\/src\/a\.css">.*?<\/style>$/s,
    );
    expect(tags.match(/<style /g)).toHaveLength(2);
  });
});

describe("sliceStyleTags", () => {
  afterEach(() => clearSliceStyles());
  const record = (key, css) => {
    const map = (globalThis[Symbol.for(REGISTRY_KEY)] ??= new Map());
    map.set(key, css);
  };

  it("is empty when nothing was recorded", () => {
    expect(sliceStyleTags()).toBe("");
  });

  it("cannot be closed early by CSS text or broken by a key", () => {
    record('s/"x<y&.css', '.a::after{content:"</style><script>x</script>"}');
    expect(sliceStyleTags()).toBe(
      '<style data-slice-css="s/&quot;x&lt;y&amp;.css">' +
        '.a::after{content:"<\\/style><script>x</script>"}</style>',
    );
  });
});

describe("withSliceCss", () => {
  it("adds the slice CSS plugin and custom media to a config", () => {
    const config = withSliceCss({ plugins: [{ name: "own" }] }, { name: "s" });
    expect(config.plugins.map((p) => p.name)).toEqual(["own", "ferryrsvp:slice-css"]);
    expect(config.css.postcss.plugins).toHaveLength(1);
  });

  it("requires the slice name and a config object", () => {
    expect(() => withSliceCss({}, {})).toThrow(/name/);
    expect(() => withSliceCss(() => ({}), { name: "s" })).toThrow(/object/);
  });
});

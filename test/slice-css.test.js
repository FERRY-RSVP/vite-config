// Slice CSS ships inside the slice's JS: `import "./x.css"` must not leave a
// standalone .css asset (lib mode emits no HTML, so nothing would link it).
// Instead the built module injects one <style> per stylesheet into <head>.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildFixture, fixtureOut } from "./fixtures/_harness.mjs";

const out = fixtureOut("slice-css");
const entry = (file, query = "") =>
  `${pathToFileURL(join(out, file)).href}${query}`;

// Just enough of a DOM for the injector: <head>, createElement, attributes.
const installDocument = () => {
  const head = {
    children: [],
    appendChild(node) { this.children.push(node); return node; },
    querySelectorAll(selector) {
      return selector === "style[data-slice-css]"
        ? this.children.filter((n) => "data-slice-css" in n.attributes)
        : [];
    },
  };
  globalThis.document = {
    head,
    createElement: (tagName) => ({
      tagName: tagName.toUpperCase(),
      attributes: {},
      textContent: "",
      setAttribute(key, value) { this.attributes[key] = String(value); },
      getAttribute(key) { return this.attributes[key] ?? null; },
    }),
  };
  return head;
};

const builtJs = () => readdirSync(out, { recursive: true })
  .filter((f) => /\.m?js$/.test(String(f)))
  .map((f) => readFileSync(join(out, String(f)), "utf8"))
  .join("\n");

const styles = (head) => head.children.map((n) => ({
  key: n.getAttribute("data-slice-css"), css: n.textContent,
}));

describe("defineSliceConfig: CSS bundled into JS", () => {
  beforeAll(() => buildFixture("slice-css"), 120_000);
  afterEach(() => { delete globalThis.document; });

  it("emits no standalone .css asset", () => {
    const files = readdirSync(out, { recursive: true });
    expect(files.filter((f) => String(f).endsWith(".css"))).toEqual([]);
  });

  it("injects each stylesheet once, in import order, keyed by slice + path", async () => {
    const head = installDocument();
    await import(entry("a.mjs"));
    await import(entry("b.mjs"));
    expect(styles(head).map((s) => s.key)).toEqual([
      "slice-css/src/shared.css",
      "slice-css/src/a.css",
    ]);
    expect(head.children.every((n) => n.tagName === "STYLE")).toBe(true);
  });

  it("does not duplicate a stylesheet when the module evaluates again", async () => {
    const head = installDocument();
    await import(entry("a.mjs", "?first"));
    await import(entry("a.mjs", "?again"));
    const keys = styles(head).map((s) => s.key);
    expect(keys).toEqual([...new Set(keys)]);
  });

  it("resolves @import and custom media at build time", () => {
    // Read from the build: the shared chunk is cached after the first import,
    // so a later test's fresh document would never see it injected.
    const css = builtJs();
    expect(css).toContain(".slice-css-shared");
    // The minifier may emit range syntax, as web-ux's own build does.
    expect(css).toMatch(/max-width:\s*1023\.98px|width\s*<=\s*1023\.98px/);
    expect(css).not.toContain("--bp-lg-down");
    expect(css).not.toContain("@custom-media");
    expect(css).not.toContain("@import");
    // Tokens are runtime CSS variables from web-ux, left untouched.
    expect(css).toContain("var(--fr-color-text-primary)");
  });

  it("is a no-op without a document (SSR, workers, plain Node)", async () => {
    await expect(import(entry("b.mjs", "?nodom"))).resolves.toBeTruthy();
  });

  it("keeps the CSS inside the JS, with no absolute build paths", () => {
    const js = builtJs();
    expect(js).toContain(".slice-css-a");
    expect(js).not.toContain(process.cwd());
  });

  it("fails the build on a CSS module import, which cannot be inlined", () => {
    expect(() => buildFixture("slice-css", "vite.config.module.mjs"))
      .toThrow(/CSS modules/);
  });
});

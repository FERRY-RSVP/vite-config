import { beforeAll, describe, expect, it } from "vitest";
import { describeBuild } from "../src/invariant.js";
import {
  FIXTURES, buildFixture, fixtureOut as out,
} from "./fixtures/_harness.mjs";

describe("describeBuild", () => {
  beforeAll(async () => {
    for (const name of FIXTURES) buildFixture(name);
  }, 120_000);

  it("slice-multi: shared module is a relative chunk, react is external", () => {
    const inv = describeBuild(out("slice-multi"));
    expect(inv.format).toBe("es");
    expect(inv.externals).toEqual(["@esm.sh/react"]);
    expect(inv.modules).toHaveLength(1);
    // The shared chunk's content hash is masked out of the invariant.
    expect(inv.modules).toEqual(["./shared-[hash].js"]);
    expect(inv.fileNames).toEqual(["a.mjs", "b.mjs", "shared-[hash].js"]);
  });

  it("slice-css: stylesheets become a JS chunk, no .css asset", () => {
    const inv = describeBuild(out("slice-css"));
    expect(inv.externals).toEqual([]);
    expect(inv.fileNames).toEqual(
      ["a.mjs", "b.mjs", "shared.css.slice-css-[hash].js"]);
    expect(inv.fileNames.some((f) => f.endsWith(".css"))).toBe(false);
  });

  it("slice-single-noapi: single entry, no imports", () => {
    expect(describeBuild(out("slice-single-noapi"))).toEqual({
      modules: [], externals: [], format: "es", fileNames: ["index.mjs"],
    });
  });

  it.each(["lib-manifest-api", "lib-manifest-noapi"])(
    "%s: manifest-owned zod is external", (name) => {
      expect(describeBuild(out(name))).toEqual({
        modules: [], externals: ["@esm.sh/zod"], format: "es",
        fileNames: ["index.mjs"],
      });
    });

  it("lib-none: everything bundles, nothing external", () => {
    expect(describeBuild(out("lib-none"))).toEqual({
      modules: [], externals: [], format: "es", fileNames: ["index.mjs"],
    });
  });

  it("lib-bundle: core + subpath inlined, zod external (the 404 regression)", () => {
    const inv = describeBuild(out("lib-bundle"));
    expect(inv).toEqual({
      modules: [], externals: ["@esm.sh/zod"], format: "es",
      fileNames: ["index.mjs"],
    });
    expect(inv.externals).not.toContain("@ferryrsvp/fixture-core");
    expect(inv.externals).not.toContain("@ferryrsvp/fixture-core/stored-sub");
  });

  it("two builds of the same fixture yield equal invariants", () => {
    const first = describeBuild(out("slice-multi"));
    buildFixture("slice-multi");
    expect(describeBuild(out("slice-multi"))).toEqual(first);
  }, 60_000);

  it("an added external changes externals but not modules", () => {
    // Same sources as lib-bundle, but without `bundle`: the core and its
    // subpath now leak out as bare imports.
    buildFixture("lib-bundle", "vite.config.leaky.mjs");
    const bundled = describeBuild(out("lib-bundle"));
    const leaky = describeBuild(out("lib-bundle", "lib-bundle-leaky"));
    expect(leaky.externals).toEqual([
      "@esm.sh/zod", "@ferryrsvp/fixture-core",
      "@ferryrsvp/fixture-core/stored-sub",
    ]);
    expect(leaky.externals).not.toEqual(bundled.externals);
    expect(leaky.modules).toEqual(bundled.modules);
  }, 60_000);
});

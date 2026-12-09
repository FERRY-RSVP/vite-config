import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { describeBuild } from "../src/invariant.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");
const root = (name) => join(fixtures, name);
const out = (name, outName = name) => join(root(name), "build", outName);

// Builds run as a child process with the fixture as cwd: the slice factory's
// vite-plugin-checker resolves tsconfig.json against cwd and process.exit()s on
// type errors, which must not take the test worker down.
const viteBin = join(
  dirname(createRequire(import.meta.url).resolve("vite/package.json")),
  "bin/vite.js");
const buildFixture = (name, configFile = "vite.config.mjs") =>
  execFileSync(process.execPath, [viteBin, "build", "--config", configFile],
    { cwd: root(name), stdio: "pipe" });

describe("describeBuild", () => {
  beforeAll(async () => {
    for (const name of [
      "slice-multi", "slice-single-noapi", "lib-manifest-api",
      "lib-manifest-noapi", "lib-none", "lib-bundle",
    ]) buildFixture(name);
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

  it("two builds of the same fixture yield equal invariants", async () => {
    const first = describeBuild(out("slice-multi"));
    buildFixture("slice-multi");
    expect(describeBuild(out("slice-multi"))).toEqual(first);
  }, 60_000);

  it("an added external changes externals but not modules", async () => {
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

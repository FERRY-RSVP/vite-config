import { describe, expect, it } from "vitest";
import { apiDefines, resolveEnvironment } from "@ferryrsvp/runtime-manifest";
import { defineLibraryConfig } from "../src/library.js";

// The production config resolves vite-plugin-checker lazily, so the callback is
// async; await covers both the Promise (production) and the plain {} (other).
const resolve = async (options, mode = "production") =>
  defineLibraryConfig(options)({ mode });

describe("defineLibraryConfig", () => {
  const base = { name: "web-x", srcFiles: ["index.js", "react.js"] };

  it("derives outDir from the name", async () => {
    expect((await resolve(base)).build.outDir).toBe("build/web-x");
  });

  it("empties the out dir", async () => {
    expect((await resolve(base)).build.emptyOutDir).toBe(true);
  });

  it("passes entries through when srcPrefix is the default", async () => {
    expect((await resolve(base)).build.lib.entry).toEqual([
      "index.js",
      "react.js",
    ]);
  });

  it("prefixes entries with srcPrefix", async () => {
    const cfg = await resolve({ ...base, srcPrefix: "src/" });
    expect(cfg.build.lib.entry).toEqual(["src/index.js", "src/react.js"]);
  });

  it("emits es format with .mjs file names", async () => {
    const { lib } = (await resolve(base)).build;
    expect(lib.formats).toEqual(["es"]);
    expect(lib.fileName(null, "index")).toBe("index.mjs");
  });

  it("returns an empty config outside production", async () => {
    expect(await resolve(base, "test")).toEqual({});
  });

  describe("apiDefines", () => {
    it("omits define entirely by default (false)", async () => {
      expect(await resolve(base)).not.toHaveProperty("define");
    });

    it("omits define entirely when apiDefines is false", async () => {
      expect(await resolve({ ...base, apiDefines: false })).not.toHaveProperty(
        "define",
      );
    });

    it("includes define equal to apiDefines(resolveEnvironment(env)) when true", async () => {
      const cfg = await resolve({ ...base, apiDefines: true });
      expect(cfg.define).toEqual(apiDefines(resolveEnvironment(process.env)));
    });
  });

  describe("checker", () => {
    it("registers no checker plugin by default (false)", async () => {
      const cfg = await resolve(base);
      const plugins = (cfg.plugins ?? []).flat(Infinity);
      expect(plugins.filter((p) => p?.name?.includes("checker"))).toHaveLength(
        0,
      );
    });

    it("registers exactly one checker plugin when true", async () => {
      const plugins = (await resolve({ ...base, checker: true })).plugins.flat(
        Infinity,
      );
      expect(plugins.filter((p) => p?.name?.includes("checker"))).toHaveLength(
        1,
      );
    });
  });

  describe("externals", () => {
    it("sets rollupOptions.external to a function by default (manifest)", async () => {
      expect(typeof (await resolve(base)).build.rollupOptions.external).toBe(
        "function",
      );
    });

    it("omits rollupOptions.external when externals is none", async () => {
      expect(
        (await resolve({ ...base, externals: "none" })).build,
      ).not.toHaveProperty("rollupOptions.external");
    });
  });

  describe("bundle (the 404 subpath fix)", () => {
    const CORE = "@ferryrsvp/ferry-consent-core";
    const externalWith = async (bundle) =>
      (await resolve({ ...base, bundle })).build.rollupOptions.external;

    // CONTROL: without `bundle`, the manifest matcher treats core (and its
    // subpaths) as external. This proves the regression test below is NOT
    // vacuous — core really is true→false ONLY because of the bundle exception,
    // so deleting the bundle logic would flip these and fail the suite.
    it("externalizes core and its subpath WITHOUT bundle (control)", async () => {
      const external = await externalWith([]);
      expect(external(CORE)).toBe(true);
      expect(external(`${CORE}/stored-consent`)).toBe(true);
    });

    it("bundles the bare id (external returns false)", async () => {
      expect((await externalWith([CORE]))(CORE)).toBe(false);
    });

    it("bundles a subpath export (external returns false)", async () => {
      expect((await externalWith([CORE]))(`${CORE}/stored-consent`)).toBe(
        false,
      );
    });

    it("keeps import-map-owned specifiers external (returns true)", async () => {
      expect((await externalWith([CORE]))("@esm.sh/zod")).toBe(true);
    });

    // rollup calls external as (source, importer, isResolved). The bundle
    // wrapper must forward those extra args to the matcher; for a non-bundled
    // id the 3-arg call must agree with the bare matcher's verdict.
    it("forwards rollup's extra args (importer, isResolved) to the matcher", async () => {
      const external = await externalWith([CORE]);
      expect(external("@esm.sh/zod", "src/index.ts", false)).toBe(
        external("@esm.sh/zod"),
      );
      expect(external("./local-relative.js", "src/index.ts", false)).toBe(
        external("./local-relative.js"),
      );
    });
  });
});

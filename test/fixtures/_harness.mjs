// Shared by test/invariant.test.js and scripts/check-invariants.mjs so both
// build and describe fixtures the same way.
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { describeBuild } from "../../src/invariant.js";

export const fixturesDir = dirname(fileURLToPath(import.meta.url));

// The gate's inputs. (lib-bundle's vite.config.leaky.mjs and slice-css's
// vite.config.module.mjs are test controls, not gate fixtures.)
export const FIXTURES = [
  "slice-multi", "slice-single-noapi", "slice-css", "lib-manifest-api",
  "lib-manifest-noapi", "lib-none", "lib-bundle",
];

export const fixtureRoot = (name) => join(fixturesDir, name);
export const fixtureOut = (name, outName = name) =>
  join(fixtureRoot(name), "build", outName);

// Builds run as a child process with the fixture as cwd: the slice factory's
// vite-plugin-checker resolves tsconfig.json against cwd and process.exit()s on
// type errors, which must not take the calling process down.
const viteBin = join(
  dirname(createRequire(import.meta.url).resolve("vite/package.json")),
  "bin/vite.js");

export const buildFixture = (name, configFile = "vite.config.mjs") =>
  execFileSync(process.execPath, [viteBin, "build", "--config", configFile],
    { cwd: fixtureRoot(name), stdio: "pipe" });

export const buildAndDescribe = (name) => {
  buildFixture(name);
  return describeBuild(fixtureOut(name));
};

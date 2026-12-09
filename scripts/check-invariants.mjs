#!/usr/bin/env node
// Smoke gate: builds every fixture under the pinned toolchain, describes the
// output (src/invariant.js) and compares it to test/__golden__/<fixture>.json.
// Exits non-zero with a per-fixture diff on any mismatch.
//
//   node scripts/check-invariants.mjs           compare (CI)
//   node scripts/check-invariants.mjs --update  rewrite the goldens (deliberate, in-PR)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { FIXTURES, buildAndDescribe } from "../test/fixtures/_harness.mjs";

const goldenDir = join(dirname(fileURLToPath(import.meta.url)),
  "..", "test", "__golden__");
const goldenPath = (name) => join(goldenDir, `${name}.json`);
const update = process.argv.includes("--update");

const show = (v) => JSON.stringify(v);
const diffKeys = (expected, actual) =>
  [...new Set([...Object.keys(expected), ...Object.keys(actual)])]
    .filter((k) => !isDeepStrictEqual(expected[k], actual[k]))
    .map((k) => `    ${k}:\n      expected ${show(expected[k])}\n      actual   ${show(actual[k])}`)
    .join("\n");

let failed = 0;
if (update) mkdirSync(goldenDir, { recursive: true });

for (const name of FIXTURES) {
  let actual;
  try {
    actual = buildAndDescribe(name);
  } catch (err) {
    failed++;
    console.error(`FAIL ${name}: build failed\n${err.stderr?.toString() || err.stdout?.toString() || err.message}`);
    continue;
  }
  if (update) {
    writeFileSync(goldenPath(name), `${JSON.stringify(actual, null, 2)}\n`);
    console.log(`updated ${name}`);
    continue;
  }
  if (!existsSync(goldenPath(name))) {
    failed++;
    console.error(`FAIL ${name}: no golden (run with --update)`);
    continue;
  }
  const expected = JSON.parse(readFileSync(goldenPath(name), "utf8"));
  if (isDeepStrictEqual(expected, actual)) console.log(`ok   ${name}`);
  else {
    failed++;
    console.error(`FAIL ${name}: invariants differ\n${diffKeys(expected, actual)}`);
  }
}

if (failed) {
  console.error(`\n${failed} fixture(s) failed. If the change is deliberate, run ` +
    "`node scripts/check-invariants.mjs --update` and commit the goldens.");
  process.exit(1);
}

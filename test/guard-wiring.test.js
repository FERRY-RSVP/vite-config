// Proves the runtime version guard is wired into BOTH entrypoints. The whole
// file runs with vite's `version` export mocked below the floor; a factory that
// forgot to call the guard would build a config instead of throwing.
import { vi, describe, test, expect } from "vitest";

vi.mock("vite", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, version: "7.3.6" };
});

const { defineSliceConfig } = await import("../src/slice.js");
const { defineLibraryConfig } = await import("../src/library.js");

describe("version guard wiring (vite mocked to 7.3.6)", () => {
  test("defineSliceConfig throws on unsupported vite", () => {
    expect(() =>
      defineSliceConfig({ name: "x", srcFiles: ["a.ts"] }),
    ).toThrow(/requires vite >=8, found 7\.3\.6/);
  });

  test("defineLibraryConfig throws on unsupported vite", () => {
    expect(() =>
      defineLibraryConfig({ name: "x", srcFiles: ["a.ts"] }),
    ).toThrow(/requires vite >=8, found 7\.3\.6/);
  });
});

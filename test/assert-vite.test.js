import { describe, test, expect } from "vitest";
import { assertViteVersion, SUPPORTED_VITE_MAJOR } from "../src/assert-vite.js";

describe("assertViteVersion", () => {
  test("default floor matches the package's declared peer range (>=8)", () => {
    expect(SUPPORTED_VITE_MAJOR).toBe(8);
  });

  test("accepts the installed major and returns it", () => {
    expect(assertViteVersion("8.4.2")).toBe(8);
    expect(assertViteVersion("8.0.0")).toBe(8);
    expect(assertViteVersion("9.1.0")).toBe(9);
  });

  test("accepts a pre-release of a supported major", () => {
    expect(assertViteVersion("8.0.0-beta.3")).toBe(8);
  });

  test("throws an actionable error below the floor, naming the found version", () => {
    expect(() => assertViteVersion("7.3.6")).toThrow(
      /@ferryrsvp\/vite-config requires vite >=8, found 7\.3\.6/,
    );
  });

  test("honours a custom floor", () => {
    expect(assertViteVersion("7.9.9", 7)).toBe(7);
    expect(() => assertViteVersion("6.0.0", 7)).toThrow(
      /requires vite >=7, found 6\.0\.0/,
    );
  });

  test("throws a clear error when the version is unreadable", () => {
    expect(() => assertViteVersion(undefined)).toThrow(
      /could not determine the installed vite version/,
    );
    expect(() => assertViteVersion("not-a-version")).toThrow(
      /could not determine the installed vite version/,
    );
  });
});

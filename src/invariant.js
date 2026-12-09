import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { init, parse } from "es-module-lexer";

// Parser: es-module-lexer (a transitive dependency of vite). Unlike a regex it
// ignores specifier-looking text inside comments and string literals.
await init;

// Bare = not relative ("."), not absolute ("/"), not a Windows drive ("C:\" or
// "C:/"). Everything left is a package id (scoped, subpath, or node: builtin).
const isRelative = (spec) => spec.startsWith(".");
const isBare = (spec) => !isRelative(spec) && !/^([/\\]|[A-Za-z]:[/\\])/.test(spec);

const listFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(join(dir, entry.name))
      : [join(dir, entry.name)]);

// Shared chunks are content-hashed ("shared-CHw6Sp0-.js"); the hash changes
// with any byte-level churn, so it is masked to keep the invariant semantic.
const maskHash = (name) => name.replace(/-[\w-]{8}(?=\.m?js$)/, "-[hash]");

const sortedUnique = (values) => [...new Set(values)].sort();

/**
 * Semantic invariant of an emitted ES library build: what was left external
 * (bare specifiers), the internal chunk graph (relative specifiers) and the
 * file set. Insensitive to byte-level churn; sensitive to the module graph.
 */
export function describeBuild(outDir) {
  const files = listFiles(outDir);
  const specifiers = files
    .filter((file) => /\.m?js$/.test(file))
    .flatMap((file) =>
      parse(readFileSync(file, "utf8"))[0]
        // n is undefined for non-literal dynamic imports; t===3 is import.meta.
        .filter((imp) => imp.n !== undefined && imp.t !== 3)
        .map((imp) => imp.n));
  return {
    modules: sortedUnique(specifiers.filter(isRelative).map(maskHash)),
    externals: sortedUnique(specifiers.filter(isBare)),
    format: "es",
    fileNames: sortedUnique(
      files.map((file) => maskHash(relative(outDir, file).split(sep).join("/")))),
  };
}

// Slice CSS ships inside the slice's JS.
//
// Slices build in Vite lib mode, which extracts a plain `import "./x.css"` into
// a standalone .css asset — and lib mode emits no HTML, so nothing links it and
// the component ships unstyled. This plugin rewrites every such import into a
// module that imports the stylesheet as a string (`?inline`, so Vite still runs
// its normal CSS pipeline: @import, PostCSS, minification) and injects it once
// into <head> as <style data-slice-css="<slice>/<path>"> when the module
// evaluates. The styles are therefore in place before the slice can render.
//
// Only production builds use it: defineSliceConfig returns {} in dev, where
// Vite serves `import "./x.css"` natively.
//
// Rendered slices also build a server bundle (withSliceCss). There is no
// document on the server, so the runtime records each stylesheet in a
// process-wide registry instead; the page build reads it with sliceStyleTags()
// (./slice-css-tags.js) and puts the same <style data-slice-css> tags into the
// page <head>. The browser injector then finds the key already present and
// skips it, so a pre-rendered page paints styled.
import { relative, resolve, sep } from "node:path";
import { REGISTRY_KEY } from "./slice-css-tags.js";

const RUNTIME_ID = "virtual:ferryrsvp-slice-css-runtime";
const RESOLVED_RUNTIME_ID = `\0${RUNTIME_ID}`;
const STYLE_PREFIX = "\0ferryrsvp-slice-css:";
// The wrapper is a script module: without a script extension Vite's own CSS
// plugin would claim the id (it matches on the trailing .css) and parse the
// wrapper as CSS.
const STYLE_SUFFIX = ".slice-css.js";

const CSS_LANGS = /\.(css|less|sass|scss|styl|stylus|pcss|postcss|sss)$/;
const CSS_MODULE = /\.module\.(css|less|sass|scss|styl|stylus|pcss|postcss|sss)$/;

// In the browser: dedupes against the DOM rather than module state, so a
// second evaluation of the same stylesheet (another copy of a chunk, a
// re-import with a query, or a <style> the page was rendered with) still finds
// the first one. Without a document (a server bundle, a worker, plain Node):
// records the stylesheet for sliceStyleTags(), first evaluation wins.
const RUNTIME = `export function injectStyle(key, css) {
  if (typeof document === "undefined") {
    const registry = (globalThis[Symbol.for(${JSON.stringify(REGISTRY_KEY)})] ??= new Map());
    if (!registry.has(key)) registry.set(key, css);
    return;
  }
  for (const node of document.head.querySelectorAll("style[data-slice-css]")) {
    if (node.getAttribute("data-slice-css") === key) return;
  }
  const style = document.createElement("style");
  style.setAttribute("data-slice-css", key);
  style.textContent = css;
  document.head.appendChild(style);
}
`;

export function sliceCssPlugin({ name }) {
  let root = process.cwd();
  return {
    name: "ferryrsvp:slice-css",
    apply: "build",
    enforce: "pre",
    configResolved(config) {
      root = config.root;
    },
    async resolveId(source, importer, options) {
      if (source === RUNTIME_ID) return RESOLVED_RUNTIME_ID;
      // Only bare stylesheet imports from script modules: anything with a query
      // (?inline, ?url, ?raw) already says what it wants, and CSS-to-CSS
      // @import is Vite's job.
      if (!importer || source.includes("?") || !CSS_LANGS.test(source)) return null;
      if (CSS_LANGS.test(importer.split("?")[0])) return null;
      if (CSS_MODULE.test(source)) {
        this.error(
          `${source} (imported by ${importer}): CSS modules are not supported ` +
            "in slices. The stylesheet is inlined as a string, which drops the " +
            "class-name map. Use plain CSS with slice-prefixed class names.",
        );
      }
      const resolved = await this.resolve(source, importer, {
        ...options, skipSelf: true,
      });
      if (!resolved || resolved.external) return null;
      // Keyed by the root-relative path: the id is printed into the bundle as
      // a module comment, and an absolute path would leak the build machine's
      // layout and make output differ between machines.
      const path = relative(root, resolved.id.split("?")[0]).split(sep).join("/");
      return {
        id: `${STYLE_PREFIX}${path}${STYLE_SUFFIX}`,
        moduleSideEffects: true,
      };
    },
    load(id) {
      if (id === RESOLVED_RUNTIME_ID) return RUNTIME;
      if (!id.startsWith(STYLE_PREFIX)) return null;
      const path = id.slice(STYLE_PREFIX.length, -STYLE_SUFFIX.length);
      const key = `${name}/${path}`;
      return [
        `import { injectStyle } from ${JSON.stringify(RUNTIME_ID)};`,
        `import css from ${JSON.stringify(`${resolve(root, path)}?inline`)};`,
        `injectStyle(${JSON.stringify(key)}, css);`,
      ].join("\n");
    },
  };
}

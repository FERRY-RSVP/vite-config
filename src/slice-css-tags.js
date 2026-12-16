// Reads the stylesheets a server bundle built with withSliceCss recorded when
// its modules evaluated (see slice-css.js), for a page build to put into the
// rendered page's <head>. Dependency-free: the page build imports it at
// runtime, next to the server bundle.

/** Symbol.for() key of the process-wide registry: Map<key, css>. */
export const REGISTRY_KEY = "ferryrsvp.slice-css";

const registry = () => globalThis[Symbol.for(REGISTRY_KEY)] ?? new Map();

/** Every recorded stylesheet, in evaluation (= browser injection) order. */
export function sliceStyles() {
  return [...registry()].map(([key, css]) => ({ key, css }));
}

const escapeAttribute = (value) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Inside <style> the HTML parser ends the element at the first "</style", so
// that sequence must not appear in the CSS. "<\/style" is the same text to CSS
// (an escaped "/"), and no longer a closing tag to HTML.
const escapeCss = (css) => css.replace(/<\/(style)/gi, "<\\/$1");

/**
 * The recorded stylesheets as <style data-slice-css="<slice>/<path>"> tags,
 * with the same keys the browser injector uses, so it skips them.
 */
export function sliceStyleTags() {
  return sliceStyles()
    .map(({ key, css }) =>
      `<style data-slice-css="${escapeAttribute(key)}">${escapeCss(css)}</style>`)
    .join("");
}

/** Forgets every recorded stylesheet (tests, or one process per build). */
export function clearSliceStyles() {
  registry().clear();
}

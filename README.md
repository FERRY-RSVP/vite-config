# @ferryrsvp/vite-config

Shared Vite config factories for FERRY-RSVP front-end packages, one per
package policy (`slice`, `library`). Consumers import the factory matching
their `ferryrsvp.policy` and pass package-specific overrides.

## Imports

- Slice consumers: `import { defineSliceConfig } from "@ferryrsvp/vite-config/slice"` (the `.` root also works).
- Library consumers: `import { defineLibraryConfig } from "@ferryrsvp/vite-config/library"`.

The `.` root barrel transitively loads `slice.js`, which statically imports the optional peer `vite-plugin-checker`. A consumer that does not install checker (the import-map libraries) must import from `@ferryrsvp/vite-config/library`, not the root, or it will fail at config load.

## Slice CSS

`defineSliceConfig` lets a slice own its styles. Write a plain import:

```ts
import "./trips.css";
```

In a production build the stylesheet is bundled into the slice's JS and, when
the module evaluates, injected once into `<head>` as
`<style data-slice-css="<slice>/<path>">`. Lib mode emits no HTML, so a
standalone `.css` asset would be linked by nothing; this keeps the styles in
place before the slice renders, with no extra request. In dev, Vite serves the
import natively.

- Breakpoints: `@custom-media` is resolved at build time
  (`postcss-custom-media`). `@import` web-ux's `breakpoints.css` at the top of
  the stylesheet that uses `@media (--bp-*)`.
- Scope: injected styles stay on the page after the route changes. Prefix every
  class with the slice name, read colours and sizes from web-ux's
  `var(--fr-*)` tokens, and never define `:root` variables in a slice.
- CSS modules (`*.module.css`) fail the build: inlining as a string drops the
  class-name map.
- Imports with a query (`?inline`, `?url`, `?raw`) are left to Vite.

### Rendered slices

A pre-rendered page paints before the slice module runs, so CSS injected by the
module would arrive after first paint. A rendered slice puts the same styles
into the page `<head>` at build time instead:

```js
// vite.server.config.mjs — the slice's SSR build
import { defineConfig } from "vite";
import { withSliceCss } from "@ferryrsvp/vite-config";

export default withSliceCss(defineConfig({ build: { ssr: "src/server.tsx" } }), {
  name: "web-discovery", // the same name as defineSliceConfig's
});
```

```js
// the page build, after importing the server bundle
import { sliceStyleTags } from "@ferryrsvp/vite-config/slice-css";

const head = composeHead(page) + sliceStyleTags();
```

On the server the runtime records each stylesheet (there is no `document`);
`sliceStyleTags()` renders them as `<style data-slice-css="<slice>/<path>">`
with the keys the browser injector uses, so the browser finds them already in
`<head>` and adds nothing. Re-render the pages whenever the slice deploys, so a
page never carries older CSS than the module that hydrates it.

## Runtime manifest

Both factories read `@ferryrsvp/runtime-manifest` at config-load time (to
externalize `@ferryrsvp/*` dependencies). Every consumer already installs it as
a git dependency (`github:FERRY-RSVP/runtime-manifest#vN`), so it is **not**
declared as a peer dependency here. A registry-range peer (e.g. `">=2"`) would
make the consumer's `npm install` / `npm update @ferryrsvp/runtime-manifest`
resolve it from the npm registry — where `@ferryrsvp/*` packages are not
published — producing a 404. The consumer's own git dependency is the single
source of the manifest version.

Distributed via moving git tags (`github:FERRY-RSVP/vite-config#v1`); there is
no registry publish and no `version` field.

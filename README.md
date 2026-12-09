# @ferryrsvp/vite-config

Shared Vite config factories for FERRY-RSVP front-end packages, one per
package policy (`slice`, `library`). Consumers import the factory matching
their `ferryrsvp.policy` and pass package-specific overrides.

## Imports

- Slice consumers: `import { defineSliceConfig } from "@ferryrsvp/vite-config/slice"` (the `.` root also works).
- Library consumers: `import { defineLibraryConfig } from "@ferryrsvp/vite-config/library"`.

The `.` root barrel transitively loads `slice.js`, which statically imports the optional peer `vite-plugin-checker`. A consumer that does not install checker (the import-map libraries) must import from `@ferryrsvp/vite-config/library`, not the root, or it will fail at config load.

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

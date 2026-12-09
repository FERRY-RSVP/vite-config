# @ferryrsvp/vite-config

Shared Vite config factories for FERRY-RSVP front-end packages, one per
package policy (`slice`, `library`). Consumers import the factory matching
their `ferryrsvp.policy` and pass package-specific overrides.

## Imports

- Slice consumers: `import { defineSliceConfig } from "@ferryrsvp/vite-config/slice"` (the `.` root also works).
- Library consumers: `import { defineLibraryConfig } from "@ferryrsvp/vite-config/library"`.

The `.` root barrel transitively loads `slice.js`, which statically imports the optional peer `vite-plugin-checker`. A consumer that does not install checker (the import-map libraries) must import from `@ferryrsvp/vite-config/library`, not the root, or it will fail at config load.

Distributed via moving git tags (`github:FERRY-RSVP/vite-config#v1`); there is
no registry publish and no `version` field.

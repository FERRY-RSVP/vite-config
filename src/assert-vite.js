// Runtime enforcement of the vite version floor.
//
// `peerDependencies.vite` declares the intent (">=8"), but peer deps are
// advisory: npm only warns on an unmet peer, it does not fail. A consumer can
// therefore keep an older vite in its lockfile and silently build against it —
// which is exactly how ferry-authentication kept building on vite 7.3.6 after
// installing this factory, surfacing only as a confusing downstream error.
//
// This guard turns that silent-wrong-vite case into an immediate, obvious
// throw at config load. It never imports vite itself (a second vite instance
// would break plugin / defineConfig identity); callers pass the consumer's own
// resolved `version` export.
//
// Keep SUPPORTED_VITE_MAJOR in step with peerDependencies.vite in package.json.
export const SUPPORTED_VITE_MAJOR = 8;

export function assertViteVersion(version, floor = SUPPORTED_VITE_MAJOR) {
  const major = Number.parseInt(String(version), 10);
  if (!Number.isInteger(major)) {
    throw new Error(
      `@ferryrsvp/vite-config could not determine the installed vite version ` +
        `(got ${JSON.stringify(version)}). It requires vite >=${floor}.`,
    );
  }
  if (major < floor) {
    throw new Error(
      `@ferryrsvp/vite-config requires vite >=${floor}, found ${version}. ` +
        `Upgrade vite to ${floor}.x in this package ` +
        `(peerDependencies.vite is ">=${floor}").`,
    );
  }
  return major;
}

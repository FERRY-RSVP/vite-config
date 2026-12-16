// Types for "@ferryrsvp/vite-config/slice-css" (read by TypeScript page builds).

/** Symbol.for() key of the process-wide registry: Map<key, css>. */
export declare const REGISTRY_KEY: string;

/** Every recorded stylesheet, in evaluation (= browser injection) order. */
export declare function sliceStyles(): { key: string; css: string }[];

/**
 * The recorded stylesheets as <style data-slice-css="<slice>/<path>"> tags,
 * with the same keys the browser injector uses, so it skips them.
 */
export declare function sliceStyleTags(): string;

/** Forgets every recorded stylesheet. */
export declare function clearSliceStyles(): void;

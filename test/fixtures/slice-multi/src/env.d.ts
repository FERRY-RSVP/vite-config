declare module "@esm.sh/react" {
  export function createElement(type: string, props?: object | null, ...children: unknown[]): unknown;
}
declare module "@esm.sh/react/jsx-runtime" {
  export const jsx: (type: unknown, props: unknown) => unknown;
  export const jsxs: (type: unknown, props: unknown) => unknown;
  export const Fragment: unknown;
}

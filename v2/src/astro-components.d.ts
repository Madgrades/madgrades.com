// Lets plain TypeScript (tsc and type-aware lint) see .astro imports in
// Container API tests; `astro check` types the components themselves.
declare module "*.astro" {
  const Component: import("astro/runtime/server/index.js").AstroComponentFactory;
  export default Component;
}

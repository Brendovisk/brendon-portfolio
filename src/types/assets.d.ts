/** A 3D model, imported as the URL it is served at (the `*.glb` rule in next.config.ts). */
declare module "*.glb" {
  const url: string;
  export default url;
}

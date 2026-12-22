# brends.me

The portfolio of Brendon Franco, Software Engineer. Live at [brends.me](https://brends.me).

The site is set like a composing room: heavy metal type on ink, proofs pulled on red stock. The name in the hero is a pile of physics letters you can grab and throw, the About portrait is drawn in type by a shader, and the footer's stack tags fall into a pile with a hoop to shoot them through.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4
- [GSAP](https://gsap.com) for motion, [Lenis](https://lenis.darkroom.engineering) for smooth scroll
- [Matter.js](https://brm.io/matter-js) for 2D physics, driving real DOM elements
- Raw WebGL2 shaders and Three.js / React Three Fiber
- Vitest and Testing Library

Every effect has a reduced-motion path, and content stays real DOM text underneath the visuals.

## The Lab

[/lab](https://brends.me/lab) is a collection of the motion and WebGL effects. Each one has a live demo, a standalone React file to copy and a prompt for AI agents. They live in `src/lab`: `registry.ts` lists them, and each effect has `effects/<slug>.tsx` and `effects/<slug>.md`.

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run lint
npx tsc --noEmit
npm run build
```

## Console

Open the browser console on the site and type `brendon.help()`.

## Fonts

[Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) by Mathieu Triay, under the SIL Open Font License.

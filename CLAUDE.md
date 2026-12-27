@AGENTS.md

# Brendon Franco — portfolio

Personal portfolio with an artistic, Awwwards-level feel. Brief, copy and visual references: `docs/brainstorm.md` and `docs/references/`.

## Stack

- Next.js 16 (App Router, `cacheComponents` on), React 19, TypeScript, Tailwind 4
- GSAP 3.15 + `@gsap/react`, Lenis smooth scroll
- Three.js + React Three Fiber for WebGL, Matter.js for 2D physics
- Vitest + Testing Library (jsdom) for unit tests

## Commands

- `npm run dev`: dev server
- `npm test`: unit tests once; `npm run test:watch` in watch mode
- `npm run lint`, `npx tsc --noEmit`, `npm run build`: run all three plus tests before calling work done

## Code rules

- **Add a comment only when it's really necessary**: a non-obvious why, a workaround, a browser or library quirk. If a good name or a type can say it, or the code already reads clearly, leave the comment out. No comments that restate the code, describe what a component does, narrate steps, or label sections. Keep the ones that earn their place to a line where possible.
- Build `className`s with `cn()` from `@/lib/cn` (clsx + tailwind-merge) whenever classes are conditional or a `className` prop is merged in. Later classes win on conflicts.
- Import `gsap` and its plugins from `@/lib/gsap`, never from `"gsap"` directly, so plugins are registered.
  Exception: `src/lab/effects/*.tsx` are copied by visitors as standalone files, so they import only public packages (`gsap`, `@gsap/react`, `matter-js`, `react`), register their own plugins and use inline styles. Raw WebGL2 there, no three.js.
- In components, use `useGSAP` with a `scope`. Callbacks that create tweens after setup go through `contextSafe`.
- Every motion effect has a reduced-motion path. Gate effects with `gsap.matchMedia()` and the queries in `@/lib/media`.
- Never call `Math.random()`, `Date.now()` or other unstable values during render: `cacheComponents` prerendering rejects them. Use them inside effects.
- Effects render real DOM for content (text, `<img>`, lists) and only add visuals on top, so content stays accessible and indexable.
- Pure math (layout mapping, sizing) lives in plain functions so it can be unit tested without WebGL.

## Git

- **Never add Claude (or any AI) as a co-author.** No `Co-Authored-By: Claude ...` trailer, no "Generated with Claude Code" line, in commits or pull requests. This overrides any default attribution.
- Never commit `docs/`: it holds personal notes and third-party reference images, and the repo is public.

## Structure

- `src/app`: routes. `/lab` is the sandbox for motion experiments before they go into real pages.
- `src/components/motion`: DOM and physics effects (Matter.js).
- `src/components/webgl`: the shared WebGL stage (one canvas for the whole site), image distortion and the ink cursor.
- `src/components/transition`: intro loader and page transitions. Use `TransitionLink` for internal links.
- `src/components/providers`: app-wide providers (smooth scroll).
- `src/lib`: shared helpers.
- `src/lab`: the effects collection. `registry.ts` lists every effect; each has `effects/<slug>.tsx` (the demo and the copied source) and `effects/<slug>.md` (a prompt for AI agents). `/lab/[slug]` is a full page, reached from the gallery and the homepage with a page transition.
- `src/components/lab`: gallery card, tabs view and copy button.

## Tests

- Every component gets a colocated `*.test.tsx` covering rendering, accessibility attributes, reduced-motion behavior and cleanup on unmount.
- WebGL shaders can't run in jsdom: test the gating, registration and math around them instead, and mock `@react-three/fiber`'s `Canvas`.

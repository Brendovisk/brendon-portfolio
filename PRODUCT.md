# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Anyone who wants to see what Brendon builds: engineers, designers and the wider dev community, and people who meet his work through LinkedIn, GitHub or a shared link. Some only skim the first screen; the curious stay to open the Lab, the blog, the console or the source.

## Product Purpose

The personal portfolio of Brendon Franco, Software Engineer: his corner of the web to show his craft, share experiments and write. Success: a visitor leaves convinced he turns designs into precise, fast, production-grade interfaces, remembers the site, and knows how to reach him.

## Positioning

Brendon is an engineer who cares about how things look and feel, not a designer. His claim is execution: structure, motion, performance and clarity, from early discussion to shipped implementation. The site itself is the main proof: its motion, physics and WebGL work have to be built to the standard he claims, and hold up under inspection (performance, accessibility, clean code in a public repo).

## Operating Context

- Visitors often arrive on a laptop, sometimes on a phone from a LinkedIn link, and decide within seconds whether to stay and explore.
- Technical reviewers may open DevTools, check Lighthouse, or read the public GitHub repo (github.com/Brendovisk/brendon-portfolio).

## Capabilities and Constraints

- Stack: Next.js 16 (App Router, `cacheComponents`), React 19, TypeScript, Tailwind 4, GSAP, Lenis, React Three Fiber, Matter.js, Vitest.
- Built and kept: intro counter loader and curtain page transitions, a shared WebGL stage (scroll/hover image distortion, ink cursor trail), Matter.js physics letters and a physics stack pile. `/lab` is the sandbox for effects.
- Every effect has a reduced-motion path; content is real DOM.
- Open: contact email address, social links (LinkedIn, GitHub) to display.

## Brand Commitments

- Name: Brendon Franco. Title: Software Engineer, focused on frontend.
- Copy (voice is plain, confident, unboastful): "I build interfaces that are precise, fast, and reliable." "I'm not a designer, but I care deeply about how things look and feel." Full copy lives in `docs/brainstorm.md` (local only, not committed).
- Typeface the owner chose: Bricolage Grotesque. Extenda is liked but its license is unconfirmed.

## Evidence on Hand

- Experience: Software Engineer at Resquared (Jan 2025 to present, remote US); Fullstack Developer, freelance (May 2024 to Dec 2024); Frontend Developer at Pride Innovations (Apr 2021 to Feb 2024, Brazil). 5+ years.
- Stack list: Next.js, TypeScript, React, Node.js, Tailwind, MongoDB, AWS, Linux, Jest, GitHub.
- Real testimonials: a recommendation from Paulo André (former CTO @Resquared, who hired Brendon), quoted in full in `src/content/site.ts`; William Spada (Software Developer @Codeminer42) and Rafael Krueger (Software Engineer @Google), exact quotes in `docs/brainstorm.md`.
- No shareable projects or case studies. Do not invent projects, clients, screenshots, metrics or outcomes. The placeholder posters in `public/lab/` are not real work.

## Product Principles

1. The site is the case study: every effect must be finished, smooth and inspectable, because there's no other work to point to.
2. Any visitor gets who, what and how to reach him within the first screen, without waiting on animation.
3. Show craft through execution quality, not volume of effects; each effect earns its place.
4. Honest claims only: no fabricated work, numbers or logos.
5. Email is the single conversion; it's reachable from every page.

## Accessibility & Inclusion

Respect `prefers-reduced-motion` everywhere (already built), keep content in real DOM, full keyboard access, and WCAG AA contrast.

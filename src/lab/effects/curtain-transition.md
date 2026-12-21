# Curtain transition

Build a React client component that demonstrates a page transition: a labelled curtain rises over the page, the content swaps while covered, and the curtain leaves upward.

## Behavior

- A small nav of pages. Clicking another page: the curtain slides in from below (0.55s `power3.out`: an in-out ease barely moves for its first third and the click feels ignored), the destination label rises into view inside it, content swaps, the label leaves, and the curtain exits upward (0.75s `power3.inOut`).
- Clicks during a running transition are ignored; clicking the current page does nothing.
- The current page link shows `aria-current="page"`.

## Build it

1. `useGSAP({ scope })` gives `contextSafe`; call it at click time (`contextSafe(() => { ... })()`) so the timeline is owned by the component and reverted on unmount.
2. One timeline: `fromTo(curtain, { yPercent: 100 }, { yPercent: 0 })`, label in, `.add(() => setCurrent(index))`, label out, curtain to `yPercent: -100`.
3. Guard with a `busy` ref cleared in `onComplete`.
4. Park the curtain with `gsap.set(curtain, { yPercent: 100 })` inside `useGSAP` (a layout effect, so no flash), never with an inline `transform: translateY(100%)`: GSAP parses that into a pixel `y` and stacks `yPercent` on top, so the curtain lands a full height off.
5. In a Next.js app, replace `setCurrent` with `router.push(href, { scroll: false })`, reset scroll while covered, and run the reveal half in an effect that fires when the pathname changes.

## Parameters

`pages`, `curtain`, `ink`, `page`, `pageText`.

## Accessibility

- Nav items are real buttons (links in an app); the curtain is `aria-hidden`.
- Reduced motion: swap instantly, no curtain.

## Acceptance checks

- Content never visibly swaps while the curtain is not fully covering it.
- Rapid clicking never leaves the curtain stuck halfway.

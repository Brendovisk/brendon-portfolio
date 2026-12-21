# Counter loader

Build a React client component: an intro loader that counts from 000 to 100, slides its number up and out, then lifts the whole cover off the page.

## Behavior

- A full-size accent-coloured cover over the page, the count bottom-left in huge type, a small label bottom-right.
- Count 0 → 100 over `duration` (1.6s) with `power2.inOut`, zero-padded to 3 digits.
- Then the number slides up out of its mask (0.5s `power3.in`) and the cover slides up 100% (0.9s `expo.inOut`), overlapping slightly.
- A Replay button runs it again.

## Build it

1. `useGSAP` scoped to the frame with `gsap.matchMedia()` using a conditions object (`motion` / `still`).
2. Tween a plain `{ value }` object and write `textContent` in `onUpdate`, so React doesn't re-render 60 times a second.
3. Wrap the number in an `overflow: hidden` element so it can slide out of view.
4. Replay: bump a counter in the `useGSAP` dependencies with `revertOnUpdate: true`.
5. In a real app, also wait for `document.fonts.ready` and the window `load` event before lifting, and hide the loader with `<noscript><style>` when JS is off.

## Parameters

`label`, `duration`, `cover`, `ink`, `page`, `pageText`.

## Accessibility

- The cover is `aria-hidden`; the page content underneath is in the DOM from the start.
- Reduced motion: show 100 and fade the cover out (0.4s) instead of moving it.

## Acceptance checks

- The count always ends exactly at 100.
- Replay mid-run restarts cleanly with no stuck cover.

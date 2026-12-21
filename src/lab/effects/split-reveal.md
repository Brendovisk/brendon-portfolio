# Split line reveal

Build a React client component where a paragraph is split into masked lines and its words rise into place when the block scrolls into view; a Replay button plays it again.

## Behavior

- Each line is clipped by its own mask; words start 120% below with a 6° rotation and rise with `expo.out` over 1s, 0.04s stagger.
- Plays when the block's top passes 80% of the viewport and reverses when scrolled back above it.
- Line breaks stay correct when the frame resizes.

## Build it

1. Register `SplitText` and `ScrollTrigger` with `useGSAP`.
2. `SplitText.create(el, { type: "lines,words", mask: "lines", autoSplit: true, onSplit(self) { return gsap.from(self.words, { ... scrollTrigger: { trigger: root, start: "top 80%", toggleActions: "play none none reverse" } }) } })`. Returning the tween from `onSplit` lets SplitText revert and rebuild it on re-split.
3. Keep a reference to the latest tween for Replay (`tween.restart()`); store it in a ref from inside the hook, never during render.
4. Revert the split on cleanup.

## Parameters

`text`, `color`, `background`.

## Accessibility

- SplitText keeps the original text readable by assistive tech (it sets `aria-label` and hides the split pieces).
- Reduced motion: no split, plain paragraph.

## Acceptance checks

- No words are visible outside their line masks mid-animation.
- Resizing the frame mid-animation re-splits without leftover inline styles.

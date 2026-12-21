# Scramble text

Build a React client component that cycles through a list of words, each one decoding out of random characters into the next. Hovering scrambles the current word immediately.

## Behavior

- Hold each word for `hold` seconds (1.4), then scramble to the next over 1s with a 0.35s reveal delay; loop forever.
- On pointer enter, pause the loop, re-scramble the current word (0.8s), then resume.

## Build it

1. Register GSAP's `ScrambleTextPlugin` (free since GSAP 3.13) and `useGSAP`.
2. Build a `gsap.timeline({ repeat: -1 })` with one `scrambleText` tween per word: `{ text: nextWord, chars, revealDelay: 0.35, speed: 0.5 }`, `ease: "none"`, `delay: hold`. Track the index in `onComplete`.
3. The hover handler goes through `contextSafe` so its tween is reverted with the component.
4. Size the type with container query units (`font-size: 15cqw` inside `container-type: inline-size`) so it fits any frame.

## Parameters

`words`, `chars`, `hold`, `color`, `background`.

## Accessibility

- The animated element is `aria-hidden`; a visually hidden element lists all words once, so screen readers aren't spammed with changes.
- Reduced motion: show the first word, no loop.

## Acceptance checks

- The word width changes don't shift the layout of surrounding content (it is centred in its own frame).
- Unmount stops the loop and leaves no pending tweens.

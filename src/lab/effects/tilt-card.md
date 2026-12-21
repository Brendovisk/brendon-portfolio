# Tilt card

Build a React client component: a card that rotates in 3D toward the pointer, with inner layers at different depths and a glare that slides across it.

## Behavior

- Pointer position over the card maps to `u, v` in −1…1. `rotationX = -v * maxTilt`, `rotationY = u * maxTilt` (default 16°), eased 0.7s `power3.out`.
- Children use `translateZ` (a frame at 20px, the title at 60px) under `transform-style: preserve-3d`, so they separate as the card turns.
- A large radial white glare (soft-light blend) moves `±40%` with the pointer.
- Leaving the frame returns the card flat. Idle for 2 seconds: the card sways on its own.

## Build it

1. `gsap.set(card, { transformPerspective: 900 })`, then `gsap.quickTo` for `rotationX`, `rotationY`, and the glare's `xPercent` / `yPercent`.
2. Clamp `u, v` so moving outside the card doesn't over-rotate.
3. Ghost motion via `gsap.ticker`; everything within `gsap.matchMedia()`.

## Parameters

`title`, `subtitle`, `maxTilt`, `card`, `ink`, `background`.

## Accessibility

- The glare is `aria-hidden`; the title remains real text.
- Reduced motion: the card stays flat.

## Acceptance checks

- Depth layers visibly parallax at full tilt; no layer clips through the card face.
- Returning to rest is smooth, never a snap.

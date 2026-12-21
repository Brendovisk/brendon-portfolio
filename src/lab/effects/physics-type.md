# Type you can throw

Build a React client component that renders a word as real DOM letters, each driven by a Matter.js rigid body, so visitors can grab, throw and stack the letters.

## Behavior

- Each character is its own `<span>` inside a container that fills its parent. Letters sit on the floor at rest.
- A mouse drag picks a letter up and throws it; letters collide with each other and with the four container walls (floor, sides, ceiling).
- On touch devices, a tap kicks every letter upward with a random sideways velocity (dragging is left to page scroll).
- About a second after mount, the middle letter gets a small hop and spin so the word reads as loose before anyone touches it.

## Build it

1. On mount, measure the container and each letter with `getBoundingClientRect()`. Store each letter's layout centre `(x0, y0)`.
2. Create `Engine.create({ gravity: { y: 1.2 } })`, one `Bodies.rectangle` per letter at its layout centre with its measured size (restitution ~0.3, friction ~0.4, a small chamfer), and four thick static walls (400px) just outside the container so fast bodies don't tunnel through.
3. Add a `MouseConstraint` on the container. Matter's `Mouse` registers wheel and touch listeners that call `preventDefault`; remove those four listeners so the page can still scroll.
4. Each `requestAnimationFrame`: `Engine.update(engine, min(dt, 16.7))`, then write `translate3d(body.x - x0, body.y - y0, 0) rotate(angle rad)` to each letter. Never move the DOM node out of flow; only transform it.
5. Clean up on unmount: cancel the frame, remove Matter's remaining mouse listeners (Mouse has no destroy), clear the world and engine, and reset every transform.

## Parameters

`text`, `color`, `blockColor`, `background`.

## Accessibility

- The wrapper `<p>` gets `aria-label={text}` and each letter span is `aria-hidden`, so screen readers hear the word once.
- Respect `prefers-reduced-motion: reduce`: skip the whole simulation and leave the letters laid out.

## Acceptance checks

- Letters can be dragged and thrown with a mouse, and never leave the frame.
- The page still scrolls with the wheel and with touch while over the effect.
- Unmounting leaves no running frame and no inline transforms.

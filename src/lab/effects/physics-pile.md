# Falling tags

Build a React client component where a list of tags drops into a pile from above the first time it scrolls into view, using Matter.js, and stays grabbable afterward.

## Behavior

- Tags are real `<li>` elements laid out at the bottom of the frame. On mount, their bodies start above the frame (one frame height plus a random extra), tilted at random.
- The simulation starts only when the component first intersects the viewport, so visitors see the drop.
- Mouse users can grab and throw tags. A "Replay" button re-runs the drop.

## Build it

1. Measure container and tags; create a body per tag at `layoutY - frameHeight - random(frameHeight)`, angle in ±0.25 rad.
2. Static walls: floor and two tall side walls, 400px thick, outside the frame. No ceiling, so tags can enter from above.
3. Render once immediately (so tags are hidden above the frame before the drop), then wait for an `IntersectionObserver` hit before starting the `requestAnimationFrame` loop.
4. Same Matter mouse caveat as any DOM physics: remove Matter's wheel and touch listeners so the page scrolls.
5. Replay by bumping a counter used as an effect dependency; the effect's cleanup resets transforms and the next run drops again.

## Parameters

`tags`, `color`, `tagColor`, `background`.

## Accessibility

- The list keeps its semantics (`<ul aria-label="Stack">`); transforms never remove items from the accessibility tree.
- Respect `prefers-reduced-motion: reduce`: skip the simulation; tags stay laid out.

## Acceptance checks

- Nothing moves until the pile is on screen; then the tags fall and settle without overlapping the walls.
- Replay restarts the drop; unmount leaves no running frame or transforms.

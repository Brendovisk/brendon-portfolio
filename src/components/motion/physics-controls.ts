import type { Vec } from "./physics-math";

type Pile = { kick: (velocity: Vec) => void };

const piles = new Set<Pile>();
let factor = 1;

/** How strong gravity is on every pile, as a share of its own; negative pulls up. */
export function gravityFactor() {
  return factor;
}

export function setGravityFactor(value: number) {
  factor = Math.max(-3, Math.min(3, value));
  return factor;
}

/** Adds a live pile to the ones `shakePiles` reaches; returns the call that removes it. */
export function registerPile(pile: Pile) {
  piles.add(pile);
  return () => {
    piles.delete(pile);
  };
}

/** Throws every live pile into the air, and returns how many there were. */
export function shakePiles(random: () => number = Math.random) {
  for (const pile of piles) pile.kick({ x: (random() * 2 - 1) * 8, y: -(12 + random() * 8) });
  return piles.size;
}

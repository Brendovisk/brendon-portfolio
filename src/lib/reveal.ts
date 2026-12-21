// The page starts under the intro loader, so content waits until the transition provider uncovers it.
let revealed = false;
const listeners = new Set<() => void>();

export function markCovered() {
  revealed = false;
}

export function markRevealed() {
  revealed = true;
  for (const listener of [...listeners]) listener();
  listeners.clear();
}

/** Runs `callback` once the page is uncovered (now, if it already is). Returns an unsubscribe. */
export function whenRevealed(callback: () => void): () => void {
  if (revealed) {
    callback();
    return () => {};
  }
  listeners.add(callback);
  return () => listeners.delete(callback);
}

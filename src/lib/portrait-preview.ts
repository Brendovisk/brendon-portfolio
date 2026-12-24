let override: string | null = null;
const listeners = new Set<() => void>();

export function portraitPreview(): string | null {
  return override ?? new URLSearchParams(window.location.search).get("portrait");
}

export function setPortraitPreview(id: string | null) {
  override = id;
  for (const listener of listeners) listener();
}

export function subscribePortraitPreview(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export type Rect = { left: number; top: number; width: number; height: number };
export type Viewport = { width: number; height: number };

/** DOM rect → center position for an orthographic camera where 1 unit = 1px and the origin is the viewport center. */
export function rectToPlane(rect: Rect, viewport: Viewport) {
  return {
    x: rect.left + rect.width / 2 - viewport.width / 2,
    y: viewport.height / 2 - (rect.top + rect.height / 2),
    width: rect.width,
    height: rect.height,
  };
}

/** UV scale that reproduces CSS `object-fit: cover` inside a shader. */
export function coverScale(planeW: number, planeH: number, imageW: number, imageH: number): [number, number] {
  if (!planeW || !planeH || !imageW || !imageH) return [1, 1];
  const planeAspect = planeW / planeH;
  const imageAspect = imageW / imageH;
  return imageAspect > planeAspect ? [planeAspect / imageAspect, 1] : [1, imageAspect / planeAspect];
}

export function isInViewport(rect: Rect, viewport: Viewport, margin = 0) {
  return (
    rect.top + rect.height > -margin &&
    rect.top < viewport.height + margin &&
    rect.left + rect.width > -margin &&
    rect.left < viewport.width + margin
  );
}

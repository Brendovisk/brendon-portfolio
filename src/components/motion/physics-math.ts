export type Vec = { x: number; y: number };
export type WindowFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
};

const DEG = Math.PI / 180;
const MIN_TILT_GRAVITY = 0.2;
const MAX_KICK = 24;

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

/**
 * Screen-space gravity (y down, unit length when the phone stands upright)
 * from DeviceOrientation angles. `screenAngle` is `screen.orientation.angle`,
 * so landscape rotates the device axes onto the screen's.
 */
export function gravityFromOrientation(beta: number, gamma: number, screenAngle = 0): Vec {
  const dx = Math.cos(beta * DEG) * Math.sin(gamma * DEG);
  const dy = Math.sin(beta * DEG);
  const t = screenAngle * DEG;
  const x = dx * Math.cos(t) + dy * Math.sin(t);
  const y = -dx * Math.sin(t) + dy * Math.cos(t);

  // A phone lying flat has no in-plane gravity; keep a little pull so the
  // type still settles instead of floating.
  const length = Math.hypot(x, y);
  if (length < 1e-3) return { x: 0, y: MIN_TILT_GRAVITY };
  if (length < MIN_TILT_GRAVITY)
    return {
      x: (x / length) * MIN_TILT_GRAVITY,
      y: (y / length) * MIN_TILT_GRAVITY,
    };
  return { x, y };
}

/**
 * Velocity kick (px per step) for bodies when the browser window moves or
 * resizes. The type lags behind a moving window, and a resizing edge flicks it
 * toward that edge and upward.
 */
export function windowKick(prev: WindowFrame, next: WindowFrame, strength = 0.35): Vec | null {
  const moveX = next.x - prev.x;
  const moveY = next.y - prev.y;
  const growW = next.width - prev.width;
  const growH = next.height - prev.height;
  if (!moveX && !moveY && !growW && !growH) return null;

  // Dragging the left or top edge moves the origin and resizes by the same
  // amount: that is an edge flick, not the whole window moving.
  const leftEdge = moveX !== 0 && growW === -moveX;
  const topEdge = moveY !== 0 && growH === -moveY;
  const x = leftEdge ? moveX : growW - moveX;
  const y = (topEdge ? 0 : -moveY) - (Math.abs(growW) + Math.abs(growH)) * 0.5;
  return { x: clamp(x * strength, MAX_KICK), y: clamp(y * strength, MAX_KICK) };
}

/** Velocity kick from DeviceMotion acceleration (m/s², device axes), ignoring hand tremor. */
export function shakeKick(ax: number, ay: number, screenAngle = 0, threshold = 3, strength = 0.8): Vec | null {
  if (Math.hypot(ax, ay) < threshold) return null;
  // Device y points to the top edge; screen y points down. The type lags behind the hand.
  const dx = -ax;
  const dy = ay;
  const t = screenAngle * DEG;
  const x = dx * Math.cos(t) + dy * Math.sin(t);
  const y = -dx * Math.sin(t) + dy * Math.cos(t);
  return { x: clamp(x * strength, MAX_KICK), y: clamp(y * strength, MAX_KICK) };
}

export type Pose = { x: number; y: number; angle: number };

/** Whether a body moved enough since its last drawn pose to be worth a style write (a resting body jitters by far less). */
export function poseChanged(last: Pose, next: Pose): boolean {
  // Written as "not close" so a NaN pose (never drawn) always counts as changed.
  return !(
    Math.abs(next.x - last.x) <= 0.05 &&
    Math.abs(next.y - last.y) <= 0.05 &&
    Math.abs(next.angle - last.angle) <= 0.0005
  );
}

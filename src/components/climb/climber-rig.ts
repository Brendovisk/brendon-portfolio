/** A point in the climber's own 3D space: x right, y up, z towards the viewer, in CSS px. */
export type Vec3 = { x: number; y: number; z: number };

const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => add(a, scale(sub(b, a), t));
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const length = (a: Vec3) => Math.sqrt(dot(a, a));
const unit = (a: Vec3): Vec3 => {
  const l = length(a);
  return l > 1e-9 ? scale(a, 1 / l) : { x: 0, y: 0, z: 0 };
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Along the handle, in pot radii: from one hand to the other (a hand's width, so they touch), and from the
 * lead hand back to the butt, which leaves a little of the handle behind the rear hand. */
const HANDS = 0.24;
const BUTT = 0.5;

/**
 * Where the elbow goes for an arm from `shoulder` reaching for `target`, with an upper arm `upper` long and a
 * forearm `lower` long, bending towards `pole`. A target out of reach straightens the arm towards it.
 */
export function elbow(shoulder: Vec3, target: Vec3, upper: number, lower: number, pole: Vec3): Vec3 {
  const toTarget = sub(target, shoulder);
  const reach = Math.min(length(toTarget), upper + lower - 1e-6);
  const along = unit(toTarget);
  // The side to bend to: the pole, less whatever of it points along the arm.
  const bend = unit(sub(pole, scale(along, dot(pole, along))));
  const cos = clamp((upper * upper + reach * reach - lower * lower) / (2 * upper * reach || 1), -1, 1);
  const sin = Math.sqrt(1 - cos * cos);
  return add(shoulder, add(scale(along, upper * cos), scale(bend, upper * sin)));
}

/** `v` turned by `yaw` about y, then by `lean` about z: the same order as a three.js Euler in "ZYX". */
export function turn(v: Vec3, yaw: number, lean: number): Vec3 {
  const x = v.x * Math.cos(yaw) + v.z * Math.sin(yaw);
  const z = -v.x * Math.sin(yaw) + v.z * Math.cos(yaw);
  return { x: x * Math.cos(lean) - v.y * Math.sin(lean), y: x * Math.sin(lean) + v.y * Math.cos(lean), z };
}

/** Pot radii to one unit of character.glb: how big the figure is against its pot. */
const FIGURE = 1.83;

/**
 * The body's measures, in pot radii, in the torso's own space: origin at the hips, y up the spine. They are
 * character.glb's, so the arms bend where its joints are; its test checks them against the file.
 */
export const BODY = {
  figure: FIGURE,
  hips: 0.35,
  shoulder: { x: 0.275 * FIGURE, y: 0.89 * FIGURE },
  chest: 0.7 * FIGURE,
  head: 1.3 * FIGURE,
  upperArm: 0.41 * FIGURE,
  /** From the elbow to the middle of the hand, where it holds the handle. */
  forearm: 0.435 * FIGURE,
  /** How far in front of the chest the handle runs, so the hands hold it before the body, not inside it. */
  reachOut: 0.75,
  leanMax: 0.34,
  yaw: 0.55,
};

export type Pose = {
  hips: Vec3;
  /** The torso's turn: `yaw` about y, towards the hammer's side, then `lean` about z. */
  yaw: number;
  lean: number;
  /** The head's turn on top of the torso's. */
  headYaw: number;
  headPitch: number;
  arms: { shoulder: Vec3; elbow: Vec3; hand: Vec3 }[];
  /** The handle, from the butt behind the hands to the hammer's head. */
  butt: Vec3;
  tip: Vec3;
  /** Which way the climber faces, -1 left to 1 right, eased so it turns rather than snaps. */
  facing: number;
};

/**
 * As with a long tool held in both hands, the hands stay near the chest and the handle slides through them:
 * with the head close in, the butt sticks out behind. `facing` is the last frame's.
 */
export function pose(pot: Vec3, hammer: Vec3, r: number, handle: number, facing = 1): Pose {
  const side = hammer.x >= pot.x ? 1 : -1;
  const turned = facing + (side - facing) * 0.12;
  const yaw = turned * BODY.yaw;
  const lean = -clamp((hammer.x - pot.x) / (4 * r), -1, 1) * BODY.leanMax;
  const hips = { x: pot.x, y: pot.y + BODY.hips * r, z: 0 };
  const at = (local: Vec3) => add(hips, scale(turn(local, yaw, lean), r));

  const chest = at({ x: 0, y: BODY.chest, z: 0 });
  const grip = { x: chest.x, y: chest.y, z: BODY.reachOut * r };
  const toward = sub({ x: hammer.x, y: hammer.y, z: grip.z }, grip);
  const distance = length(toward);
  const along = distance > 1e-6 ? scale(toward, 1 / distance) : { x: side, y: 0, z: 0 };
  // The arm on the hammer's side takes the hand nearer the head; between, they share, so nothing swaps at once.
  const share = (turned + 1) / 2;
  const shoulders = [-1, 1].map((s) => at({ x: s * BODY.shoulder.x, y: BODY.shoulder.y, z: 0 }));
  const arm = (BODY.upperArm + BODY.forearm) * r;
  const hands = (leadAt: number) => {
    const lead = add(grip, scale(along, leadAt));
    const rear = add(grip, scale(along, leadAt - HANDS * r));
    return [mix(lead, rear, share), mix(rear, lead, share)];
  };
  const reaches = (leadAt: number) => hands(leadAt).every((hand, i) => length(sub(hand, shoulders[i])) <= arm);

  // The handle never stretches: past the arms' reach, the drawn head stops short of the physics head.
  let leadAt = clamp(distance - handle + BUTT * r, -0.4 * r, Math.min(2 * r, distance - 0.7 * r));
  if (!reaches(leadAt)) {
    let lo = -0.4 * r;
    let hi = leadAt;
    for (let k = 0; k < 16; k++) {
      const mid = (lo + hi) / 2;
      if (reaches(mid)) lo = mid;
      else hi = mid;
    }
    leadAt = lo;
  }
  const tip = add(grip, scale(along, Math.min(distance, leadAt - BUTT * r + handle)));
  const butt = add(tip, scale(along, -handle));

  const arms = hands(leadAt).map((hand, i) => {
    const s = i ? 1 : -1;
    const pole = { x: s * 0.6, y: -1, z: -0.5 };
    const shoulder = shoulders[i];
    return { shoulder, elbow: elbow(shoulder, hand, BODY.upperArm * r, BODY.forearm * r, pole), hand };
  });

  const head = at({ x: 0, y: BODY.head, z: 0 });
  const headPitch = clamp(Math.atan2(hammer.y - head.y, Math.abs(hammer.x - head.x) + r), -0.5, 0.5) * 0.6;
  return { hips, yaw, lean, headYaw: turned * 0.45, headPitch, arms, butt, tip, facing: turned };
}

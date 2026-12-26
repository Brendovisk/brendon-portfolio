import Matter from "matter-js";
import {
  above,
  clampReach,
  contactFriction,
  keepTouch,
  limitReach,
  sweep,
  type Box,
  type Touch,
  type Vec,
} from "./climb-math";

export const SETTINGS = {
  reach: 200,
  reachMin: 20,
  strength: 3,
  spring: 0.5,
  damping: 0.9,
  headWeight: 0.1,
  headRadius: 12,
  headHold: 82,
  headSlide: 1.2,
  headDrag: 0.01,
  sensitivity: 1,

  potRadius: 34,
  potHold: 28,
  potSlide: 0.35,
  potDrag: 0.004,
  bounce: 0,

  gravity: 1.3,
  solverPasses: 10,

  cameraFollow: 0.15,
  cameraHeight: 0.55,
};

export type Settings = typeof SETTINGS;

export const STEP_MS = 1000 / 60;
// Matter's Body.update adds force / mass × Δt² to the velocity, in px per step.
const DT2 = STEP_MS ** 2;
const GRAVITY_SCALE = 0.001;
const POT_DENSITY = 0.004;
// A pot hanging at full reach is stopped by the handle only every few steps; between them its pull fades.
const TENSION_FADE = 0.9;
const NO_PULL: Vec = { x: 0, y: 0 };

// Pot and head share a negative group, so they never collide with each other, only with the page. Each has a
// category of its own, so a one-way line can let one through while it holds the other up.
const POT = 0x2;
const HEAD = 0x4;
const LINE = 0x8;

export type Climb = ReturnType<typeof createClimb>;

export function createClimb(
  terrain: readonly Box[],
  start: Vec,
  width: number,
  height: number,
  settings: Settings = SETTINGS,
) {
  const engine = Matter.Engine.create({ gravity: { x: 0, y: settings.gravity, scale: GRAVITY_SCALE } });
  engine.positionIterations = settings.solverPasses;
  engine.velocityIterations = Math.max(1, Math.round(settings.solverPasses * 0.66));
  const ground = terrain.map((box) =>
    Matter.Bodies.rectangle(
      (box.left + box.right) / 2,
      (box.top + box.bottom) / 2,
      Math.max(1, box.right - box.left),
      Math.max(1, box.bottom - box.top),
      { isStatic: true, angle: box.angle ?? 0, collisionFilter: box.oneWay ? { category: LINE, mask: 0 } : {} },
    ),
  );
  const lines = ground.flatMap((body, i) => (terrain[i].oneWay ? [{ body, box: terrain[i] }] : []));
  const walls = [
    Matter.Bodies.rectangle(-50, height / 2, 100, height * 2, { isStatic: true }),
    Matter.Bodies.rectangle(width + 50, height / 2, 100, height * 2, { isStatic: true }),
    Matter.Bodies.rectangle(width / 2, height + 50, width * 2, 100, { isStatic: true }),
  ];
  const blocks: Box[] = [
    ...terrain,
    { left: -100, right: 0, top: -height, bottom: height * 2 },
    { left: width, right: width + 100, top: -height, bottom: height * 2 },
    { left: -width, right: width * 2, top: height, bottom: height + 100 },
  ];

  const { potRadius, headRadius } = settings;
  const reach = Math.max(settings.reachMin, settings.reach);
  // Matter's friction is off: its circles are polygons, so whether a pot that can't turn holds on a slope
  // depended on which corner touched it. Friction is computed in grip() instead.
  const material = { density: POT_DENSITY, friction: 0, frictionStatic: 0, restitution: settings.bounce };
  const pot = Matter.Bodies.circle(start.x, start.y, potRadius, {
    ...material,
    frictionAir: settings.potDrag,
    collisionFilter: { group: -1, category: POT, mask: ~0 },
  });
  Matter.Body.setInertia(pot, Infinity);
  const head = Matter.Bodies.circle(start.x, start.y - settings.reachMin, headRadius, {
    ...material,
    frictionAir: settings.headDrag,
    collisionFilter: { group: -1, category: HEAD, mask: ~0 },
  });
  Matter.Body.setDensity(head, (settings.headWeight * pot.mass) / head.area);
  Matter.Composite.add(engine.world, [...ground, ...walls, pot, head]);

  const pushCap = settings.strength * pot.mass * GRAVITY_SCALE * settings.gravity;
  const holdMu = (degrees: number) => Math.tan((Math.min(89, degrees) * Math.PI) / 180);
  const headGrip = holdMu(settings.headHold);
  const potGrip = holdMu(settings.potHold);

  let aim: Vec = { x: 0, y: -settings.reachMin };
  let potTouch: Touch | null = null;
  let headTouch: Touch | null = null;
  let tension = NO_PULL;

  const capped = (force: Vec) => {
    const size = Math.hypot(force.x, force.y);
    return size > pushCap ? { x: (force.x * pushCap) / size, y: (force.y * pushCap) / size } : force;
  };

  // Matter's normal points from bodyB into bodyA; these point from the surface towards our body.
  function readContacts() {
    const potNormals: Vec[] = [];
    const headNormals: Vec[] = [];
    for (const pair of engine.pairs.list) {
      if (!pair.isActive) continue;
      const { bodyA, bodyB, collision } = pair;
      const { x, y } = collision.normal;
      if (bodyA === pot) potNormals.push({ x, y });
      else if (bodyB === pot) potNormals.push({ x: -x, y: -y });
      if (bodyA === head) headNormals.push({ x, y });
      else if (bodyB === head) headNormals.push({ x: -x, y: -y });
    }
    potTouch = keepTouch(potTouch, potNormals, { ...pot.position });
    headTouch = keepTouch(headTouch, headNormals, { ...head.position });
  }

  // A fast swing or a long fall can carry a body further in one step than a thin line is thick, and the solver
  // then pushes it out the far side. Such a move is stopped where it first met the line instead.
  function keepOut(body: Matter.Body, from: Vec, r: number) {
    const to = body.position;
    if (Math.hypot(to.x - from.x, to.y - from.y) < 2) return;
    const swept = {
      left: Math.min(from.x, to.x) - r,
      right: Math.max(from.x, to.x) + r,
      top: Math.min(from.y, to.y) - r,
      bottom: Math.max(from.y, to.y) + r,
    };
    let first: { t: number; normal: Vec } | null = null;
    for (const box of blocks) {
      if (box.oneWay && !above(from, r, box)) continue;
      const tilt = box.angle ? Math.max(box.right - box.left, box.bottom - box.top) : 0;
      if (box.right + tilt < swept.left || box.left - tilt > swept.right) continue;
      if (box.bottom + tilt < swept.top || box.top - tilt > swept.bottom) continue;
      const hit = sweep(from, to, r, box);
      if (hit && (!first || hit.t < first.t)) first = hit;
    }
    if (!first) return;
    const { t, normal } = first;
    Matter.Body.setPosition(body, {
      x: from.x + (to.x - from.x) * t + normal.x * 0.5,
      y: from.y + (to.y - from.y) * t + normal.y * 0.5,
    });
    const into = Math.min(0, body.velocity.x * normal.x + body.velocity.y * normal.y);
    Matter.Body.setVelocity(body, { x: body.velocity.x - into * normal.x, y: body.velocity.y - into * normal.y });
  }

  // A rigid handle, so a falling pot can't stretch the spring past reach and bounce back like a bungee. A head
  // pulled into what it touches (hooked) stays put; one merely lying there is dragged along. A hooked head
  // takes the stop as `tension`, which only presses it into its hold: applied as a force, it drove the head
  // through thin holds.
  function handle(potFrom: Vec) {
    const pull = { x: pot.position.x - head.position.x, y: pot.position.y - head.position.y };
    const held = !!headTouch?.normals.some((n) => pull.x * n.x + pull.y * n.y < 0);
    tension = held ? { x: tension.x * TENSION_FADE, y: tension.y * TENSION_FADE } : NO_PULL;
    const limited = limitReach(
      { position: pot.position, velocity: pot.velocity, give: 1 / pot.mass },
      { position: head.position, velocity: head.velocity, give: held ? 0 : 1 / head.mass },
      reach,
    );
    if (!limited) return;
    const [nextPot, nextHead] = limited;
    if (held) {
      const stopped = {
        x: nextPot.position.x - pot.position.x + nextPot.velocity.x - pot.velocity.x,
        y: nextPot.position.y - pot.position.y + nextPot.velocity.y - pot.velocity.y,
      };
      tension = capped({ x: (-stopped.x * pot.mass) / DT2, y: (-stopped.y * pot.mass) / DT2 });
    }
    Matter.Body.setPosition(pot, nextPot.position);
    Matter.Body.setVelocity(pot, nextPot.velocity);
    Matter.Body.setPosition(head, nextHead.position);
    Matter.Body.setVelocity(head, nextHead.velocity);
    keepOut(pot, potFrom, potRadius);
  }

  // Friction on the contact pressed hardest, so a pot wedged in a corner grips on the surface carrying it.
  // `load` adds grip without moving the body: its part into the surface also holds it against a pull off it.
  function grip(body: Matter.Body, touch: Touch | null, push: Vec, mu: number, slideMu: number, load = NO_PULL) {
    if (!touch?.normals.length) return push;
    const g = body.mass * GRAVITY_SCALE * settings.gravity;
    const total = { x: push.x + load.x, y: push.y + g + load.y };
    const pressing = (n: Vec) => -(total.x * n.x + total.y * n.y);
    const n = touch.normals.reduce((best, other) => (pressing(other) > pressing(best) ? other : best));
    const into = Math.min(0, load.x * n.x + load.y * n.y);
    const pressed = { x: push.x + into * n.x, y: push.y + g + into * n.y };
    const { force, stick } = contactFriction(pressed, body.velocity, n, body.mass, mu, slideMu, DT2);
    if (stick) {
      const t = { x: -n.y, y: n.x };
      const sliding = body.velocity.x * t.x + body.velocity.y * t.y;
      Matter.Body.setVelocity(body, { x: body.velocity.x - sliding * t.x, y: body.velocity.y - sliding * t.y });
    }
    const heldDown = Math.min(Math.max(0, push.x * n.x + push.y * n.y), -into);
    return { x: push.x + force.x - heldDown * n.x, y: push.y + force.y - heldDown * n.y };
  }

  return {
    pot,
    head,
    potRadius,
    headRadius,
    get aim() {
      return aim;
    },
    setAim(next: Vec) {
      aim = clampReach(next, settings.reachMin, reach);
      return aim;
    },
    step() {
      // Whatever pushes the head pushes the pot back, so a head pressed into a ledge lifts the climber.
      const reduced = (pot.mass * head.mass) / (pot.mass + head.mass);
      const { spring, damping } = settings;
      const ax = spring * (pot.position.x + aim.x - head.position.x) - damping * (head.velocity.x - pot.velocity.x);
      const ay = spring * (pot.position.y + aim.y - head.position.y) - damping * (head.velocity.y - pot.velocity.y);
      const push = capped({ x: (reduced * ax) / DT2, y: (reduced * ay) / DT2 });
      const onHead = grip(head, headTouch, push, headGrip, settings.headSlide, tension);
      const onPot = grip(pot, potTouch, { x: -push.x, y: -push.y }, potGrip, settings.potSlide);
      Matter.Body.applyForce(head, head.position, onHead);
      Matter.Body.applyForce(pot, pot.position, onPot);
      // A one-way line holds up only what starts the step above it.
      for (const { body, box } of lines)
        body.collisionFilter.mask =
          (above(pot.position, potRadius, box) ? POT : 0) | (above(head.position, headRadius, box) ? HEAD : 0);
      const potFrom = { ...pot.position };
      const headFrom = { ...head.position };
      Matter.Engine.update(engine, STEP_MS);
      keepOut(pot, potFrom, potRadius);
      keepOut(head, headFrom, headRadius);
      readContacts();
      handle(potFrom);
    },
    reset(at: Vec) {
      Matter.Body.setPosition(pot, at);
      Matter.Body.setVelocity(pot, { x: 0, y: 0 });
      Matter.Body.setAngle(pot, 0);
      Matter.Body.setAngularVelocity(pot, 0);
      Matter.Body.setPosition(head, { x: at.x + aim.x, y: at.y + aim.y });
      Matter.Body.setVelocity(head, { x: 0, y: 0 });
      potTouch = null;
      headTouch = null;
      tension = NO_PULL;
    },
    dispose() {
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    },
  };
}

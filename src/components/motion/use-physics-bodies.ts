"use client";

import { type RefObject } from "react";
import Matter from "matter-js";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";
import { FINE_POINTER, MOTION_OK, matches } from "@/lib/media";
import { whenRevealed } from "@/lib/reveal";
import {
  gravityFromOrientation,
  hoopStep,
  lob,
  poseChanged,
  shakeKick,
  windowKick,
  type Pose,
  type Rim,
  type Shot,
  type Vec,
  type WindowFrame,
} from "./physics-math";
import { gravityFactor, registerPile } from "./physics-controls";

export type PhysicsOptions = {
  selector?: string;
  /** "glyph": bare letters, body slightly shorter than the line box. "box": solid blocks. "pill": rounded labels. */
  shape?: "glyph" | "box" | "pill";
  /** "layout": bodies start where the DOM placed them. "above": they drop in from above the container. */
  spawn?: "layout" | "above";
  /** "mount": simulate right away. "enter": wait until the container scrolls into view. */
  startOn?: "mount" | "enter";
  gravity?: number;
  /** Hops one body once after `delay` seconds, so the pile reads as loose before anyone touches it. */
  nudge?: { index: number; delay: number };
  /**
   * Bodies wait just above the container and drop in, in random order, once the page is uncovered
   * (see `@/lib/reveal`): after `delay` seconds, roughly one every `stagger`.
   */
  entrance?: { delay: number; stagger: number };
  /** Moving or resizing the browser window throws the bodies around. */
  shake?: boolean;
  /** On phones, gravity follows the device tilt and a shake kicks the bodies. */
  tilt?: boolean;
  /**
   * A hoop to throw bodies through: a `[data-hoop-rim]` element whose ends are solid, hung from the
   * right wall, which serves as its board. A tap lobs the body towards it. Scoring starts with the visitor's
   * first touch, so the entrance can't score.
   */
  hoop?: { onScore: (points: number) => void };
};

type OrientationPermission = {
  requestPermission?: () => Promise<"granted" | "denied">;
};

const readWindow = (): WindowFrame => ({
  x: window.screenX,
  y: window.screenY,
  width: window.innerWidth,
  height: window.innerHeight,
});

const screenAngle = () => window.screen?.orientation?.angle ?? 0;

const MAX_SPEED = 22;
// Friction keeps blocks put on a gentle tilt; exaggerate the sideways pull so
// the type answers a casual tilt of the wrist.
const TILT_GAIN = 2;

const WALL = 400;
const STEP_MS = 1000 / 60;
// Matter's own default, scaled by the console's gravity factor.
const GRAVITY_SCALE = 0.001;
const FRICTION_AIR = 0.012;

// Bodies are positioned relative to the border box, but they must rest
// against the padding box, inside any border the container draws.
function innerBounds(el: HTMLElement) {
  return {
    left: el.clientLeft,
    top: el.clientTop,
    right: el.clientLeft + el.clientWidth,
    bottom: el.clientTop + el.clientHeight,
  };
}

type Item = {
  el: HTMLElement;
  body: Matter.Body;
  x0: number;
  y0: number;
  w: number;
  h: number;
  /** The angle the body is set at: 0, or half a turn for a flipped one. */
  rest: number;
  drawn: Pose;
};

export function usePhysicsBodies(
  containerRef: RefObject<HTMLElement | null>,
  {
    selector = "[data-body]",
    shape = "glyph",
    spawn = "layout",
    startOn = "mount",
    gravity = 1.2,
    nudge,
    entrance,
    shake = false,
    tilt = false,
    hoop,
  }: PhysicsOptions = {},
  dependencies: unknown[] = [],
) {
  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, (context) => {
        const { Engine, Events, Bodies, Body, Composite, Mouse, MouseConstraint, Query } = Matter;

        const engine = Engine.create({ gravity: { x: 0, y: gravity } });
        const box = container.getBoundingClientRect();

        const inner = innerBounds(container);
        const floor = Bodies.rectangle(box.width / 2, inner.bottom + WALL / 2, box.width * 4, WALL, { isStatic: true });
        const left = Bodies.rectangle(inner.left - WALL / 2, 0, WALL, box.height * 4, { isStatic: true });
        const right = Bodies.rectangle(inner.right + WALL / 2, 0, WALL, box.height * 4, { isStatic: true });
        const ceiling = Bodies.rectangle(box.width / 2, inner.top - WALL / 2, box.width * 4, WALL, { isStatic: true });

        const items: Item[] = gsap.utils.toArray<HTMLElement>(selector, container).map((el) => {
          const r = el.getBoundingClientRect();
          const x0 = r.left - box.left + r.width / 2;
          const y0 = r.top - box.top + r.height / 2;
          const radius =
            shape === "pill" ? r.height / 2 : Math.min(r.width, r.height) * (shape === "glyph" ? 0.12 : 0.03);
          const startY = entrance
            ? inner.top - r.height / 2 - gsap.utils.random(0, r.height * 0.6)
            : spawn === "above"
              ? y0 - box.height - gsap.utils.random(0, box.height)
              : y0;
          const body = Bodies.rectangle(x0, startY, r.width, shape === "glyph" ? r.height * 0.8 : r.height, {
            restitution: 0.35,
            friction: 0.4,
            frictionAir: FRICTION_AIR,
            chamfer: { radius },
          });
          if (shape === "pill") {
            // Extra rotational inertia keeps labels from landing upside down.
            Body.setInertia(body, body.inertia * 6);
          }
          // A set-upside-down element (data-flipped) starts half a turn round and so lands that way.
          const flip = el.hasAttribute("data-flipped") ? Math.PI : 0;
          const tilt = entrance ? 0.2 : spawn === "above" ? 0.25 : 0;
          Body.setAngle(body, flip + gsap.utils.random(-tilt, tilt));
          // Entering bodies get their spin as they drop.
          if (!entrance) Body.setAngularVelocity(body, gsap.utils.random(-0.03, 0.03));
          return {
            el,
            body,
            x0,
            y0,
            w: el.offsetWidth,
            h: el.offsetHeight,
            rest: flip,
            drawn: { x: NaN, y: NaN, angle: NaN },
          };
        });

        const mouse = Mouse.create(container);
        const handlers = mouse as unknown as Record<
          "mousemove" | "mousedown" | "mouseup" | "mousewheel",
          EventListener
        >;
        // Matter's wheel and touch listeners call preventDefault, which would
        // block page scrolling; touch devices get tap-to-kick instead.
        const matterListeners = [
          ["wheel", handlers.mousewheel],
          ["touchmove", handlers.mousemove],
          ["touchstart", handlers.mousedown],
          ["touchend", handlers.mouseup],
        ] as const;
        for (const [type, fn] of matterListeners) container.removeEventListener(type, fn);

        const drag = MouseConstraint.create(engine, {
          mouse,
          constraint: { stiffness: 0.18, damping: 0.1 },
        });
        // Entering bodies start above the ceiling's line, so the ceiling waits until they are all inside.
        let ceilingPending = (shake || tilt) && Boolean(entrance);
        let ceilingIn = (shake || tilt) && !entrance;
        // While the entrance settles, slow bodies are turned back towards their set angle, so a
        // random fall still ends in a readable word. Afterwards physics is left alone.
        let righting = false;
        Composite.add(engine.world, [
          floor,
          left,
          right,
          ...((shake || tilt) && !entrance ? [ceiling] : []),
          drag,
          ...(entrance ? [] : items.map((i) => i.body)),
        ]);
        const stopWaiting = entrance
          ? whenRevealed(() =>
              // Created after setup, so add them to the context to have them killed on cleanup.
              context.add(() => {
                let at = entrance.delay;
                for (const { body, h } of gsap.utils.shuffle([...items])) {
                  gsap.delayedCall(at, () => {
                    Composite.add(engine.world, body);
                    // Thrown down rather than dropped from rest, so each one lands with a snap. The spin
                    // stays small enough that it rocks back onto its foot instead of landing on its side.
                    // Speeds scale with the letter, so small type lands as gently as large type.
                    Body.setVelocity(body, {
                      x: gsap.utils.random(-0.0035, 0.0035) * h,
                      y: gsap.utils.random(0.045, 0.085) * h,
                    });
                    Body.setAngularVelocity(body, gsap.utils.random(-0.015, 0.015));
                  });
                  at += entrance.stagger * gsap.utils.random(0.3, 1.9);
                }
                righting = true;
                gsap.delayedCall(at + 1.8, () => {
                  righting = false;
                });
              }),
            )
          : () => {};

        if (nudge) {
          gsap.delayedCall(nudge.delay, () => {
            const target = items[nudge.index]?.body;
            if (!target) return;
            Body.setVelocity(target, { x: 1.5, y: -6 });
            Body.setAngularVelocity(target, -0.08);
          });
        }

        const rimEl = hoop && container.querySelector<HTMLElement>("[data-hoop-rim]");
        let hoopBodies: Matter.Body[] = [];
        let rim: Rim | null = null;
        const placeHoop = () => {
          if (!rimEl) return;
          Composite.remove(engine.world, hoopBodies);
          const b = container.getBoundingClientRect();
          const r = rimEl.getBoundingClientRect();
          const radius = r.height / 2;
          const y = r.top - b.top + radius;
          hoopBodies = [
            Bodies.circle(r.left - b.left + radius, y, radius, {
              isStatic: true,
            }),
            Bodies.circle(r.right - b.left - radius, y, radius, {
              isStatic: true,
            }),
          ];
          Composite.add(engine.world, hoopBodies);
          rim = {
            left: r.left - b.left + radius * 2,
            right: r.right - b.left - radius * 2,
            y: r.top - b.top,
          };
        };
        placeHoop();

        let scoring = false;
        const shots = new Map<Matter.Body, Shot & { prev: Vec }>(
          items.map(({ body }) => [body, { armed: false, touched: false, prev: { ...body.position } }]),
        );
        const onCollision = ({ pairs }: Matter.IEventCollision<Matter.Engine>) => {
          for (const { bodyA, bodyB } of pairs) {
            // A lobbed body flies without air drag (so it lands where it was aimed) until it hits something.
            bodyA.frictionAir = bodyB.frictionAir = FRICTION_AIR;
            const hoopPart = (body: Matter.Body) => body === right || hoopBodies.includes(body);
            const shot = hoopPart(bodyA) ? shots.get(bodyB) : hoopPart(bodyB) ? shots.get(bodyA) : null;
            if (shot) shot.touched = true;
          }
        };
        if (rimEl) Events.on(engine, "collisionStart", onCollision);
        const startScoring = () => {
          scoring = true;
        };
        if (rimEl) container.addEventListener("pointerdown", startScoring);

        const kick = ({ x, y }: Vec) => {
          for (const { body } of items) {
            Body.setVelocity(body, {
              x: gsap.utils.clamp(-MAX_SPEED, MAX_SPEED, body.velocity.x + x),
              y: gsap.utils.clamp(-MAX_SPEED, MAX_SPEED, body.velocity.y + y),
            });
            Body.setAngularVelocity(body, body.angularVelocity + gsap.utils.random(-0.02, 0.02));
          }
        };

        const onOrientation = (e: DeviceOrientationEvent) => {
          if (e.beta === null || e.gamma === null) return;
          const g = gravityFromOrientation(e.beta, e.gamma, screenAngle());
          engine.gravity.x = g.x * gravity * TILT_GAIN;
          engine.gravity.y = g.y * gravity;
        };
        const onMotion = (e: DeviceMotionEvent) => {
          const a = e.acceleration;
          if (a?.x == null || a.y == null) return;
          const k = shakeKick(a.x, a.y, screenAngle());
          if (k) kick(k);
        };
        if (tilt) {
          window.addEventListener("deviceorientation", onOrientation);
          window.addEventListener("devicemotion", onMotion);
        }
        // iOS only delivers sensor events after a permission request made during
        // user activation, which touchend grants and pointerdown does not. A
        // request that fails for lack of activation is retried on the next tap.
        let answered = false;
        const askSensors = async () => {
          if (answered) return;
          const orientation = window.DeviceOrientationEvent as OrientationPermission | undefined;
          const motion = window.DeviceMotionEvent as OrientationPermission | undefined;
          if (!orientation?.requestPermission) {
            answered = true;
            return;
          }
          try {
            const state = await orientation.requestPermission();
            answered = true;
            // Both sensors share one permission on iOS, so this resolves without a second prompt.
            if (state === "granted") await motion?.requestPermission?.();
          } catch {}
        };
        if (tilt && !matches(FINE_POINTER)) container.addEventListener("touchend", askSensors);

        const onTap = (e: PointerEvent) => {
          if (e.pointerType === "mouse") return;
          const b = container.getBoundingClientRect();
          const [hit] = Query.point(
            items.map((i) => i.body),
            { x: e.clientX - b.left, y: e.clientY - b.top },
          );
          if (!hit) return;
          const g = engine.gravity.y * engine.gravity.scale * STEP_MS ** 2;
          if (!rim || g <= 0) {
            Body.setVelocity(hit, { x: gsap.utils.random(-8, 8), y: -18 });
            return;
          }
          const target = { x: (rim.left + rim.right) / 2, y: rim.y };
          const v = lob(hit.position, target, g, (rim.right - rim.left) * gsap.utils.random(0.5, 0.9));
          hit.frictionAir = 0;
          Body.setVelocity(hit, {
            x: v.x * gsap.utils.random(0.88, 1.12),
            y: v.y,
          });
          Body.setAngularVelocity(hit, gsap.utils.random(-0.05, 0.05));
        };
        if (!matches(FINE_POINTER)) container.addEventListener("pointerdown", onTap);

        const render = () => {
          for (const item of items) {
            const { el, body, x0, y0 } = item;
            const pose = {
              x: body.position.x,
              y: body.position.y,
              angle: body.angle,
            };
            // Resting bodies skip the write, so a settled stick costs no style or layer work.
            if (!poseChanged(item.drawn, pose)) continue;
            item.drawn = pose;
            el.style.transform = `translate3d(${body.position.x - x0}px, ${body.position.y - y0}px, 0) rotate(${body.angle}rad)`;
          }
        };
        render();

        let running = startOn === "mount";
        let visible = true;
        const io = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
        });
        io.observe(container);

        const trigger =
          startOn === "enter"
            ? ScrollTrigger.create({
                trigger: container,
                start: "top 85%",
                once: true,
                onEnter: () => {
                  running = true;
                },
              })
            : null;

        // No event fires when the window is dragged across the screen, so poll its frame.
        let frame = readWindow();
        const tick = (_time: number, deltaMs: number) => {
          if (!running || !visible) return;
          if (shake) {
            const next = readWindow();
            const k = windowKick(frame, next);
            frame = next;
            if (k) kick(k);
          }
          if (righting) {
            for (const { body, rest } of items) {
              if (Math.hypot(body.velocity.x, body.velocity.y) > 2) continue;
              const off = Math.atan2(Math.sin(body.angle - rest), Math.cos(body.angle - rest));
              Body.setAngularVelocity(body, body.angularVelocity * 0.9 - off * 0.02);
            }
          }
          engine.gravity.scale = GRAVITY_SCALE * gravityFactor();
          // Gravity turned upward would carry the bodies out of a pile with no ceiling.
          if (gravityFactor() < 0 && !ceilingIn && !ceilingPending) {
            ceilingIn = true;
            Composite.add(engine.world, ceiling);
          }
          Engine.update(engine, Math.min(deltaMs, STEP_MS));
          if (rim) {
            for (const [body, shot] of shots) {
              const points = scoring ? hoopStep(shot, shot.prev, body.position, rim) : 0;
              shot.prev = { ...body.position };
              if (points) hoop!.onScore(points);
            }
          }
          if (ceilingPending && items.every(({ body }) => body.bounds.min.y > inner.top)) {
            ceilingPending = false;
            ceilingIn = true;
            Composite.add(engine.world, ceiling);
          }
          render();
        };
        gsap.ticker.add(tick);
        const unregister = registerPile({ kick });

        const onResize = () => {
          const b = container.getBoundingClientRect();
          const bounds = innerBounds(container);
          Body.setPosition(floor, {
            x: b.width / 2,
            y: bounds.bottom + WALL / 2,
          });
          Body.setPosition(ceiling, {
            x: b.width / 2,
            y: bounds.top - WALL / 2,
          });
          Body.setPosition(left, { x: bounds.left - WALL / 2, y: 0 });
          Body.setPosition(right, { x: bounds.right + WALL / 2, y: 0 });
          placeHoop();

          // Fluid type changes size with the viewport: resize each body to its
          // element and re-read its untransformed layout origin.
          for (const item of items) {
            const { el, body } = item;
            const w = el.offsetWidth;
            const h = el.offsetHeight;
            if (w && h && (w !== item.w || h !== item.h)) {
              const angle = body.angle;
              Body.setAngle(body, 0);
              Body.scale(body, w / item.w, h / item.h);
              Body.setAngle(body, angle);
              item.w = w;
              item.h = h;
            }
            item.x0 = el.offsetLeft + container.clientLeft + w / 2;
            item.y0 = el.offsetTop + container.clientTop + h / 2;
            item.drawn = { x: NaN, y: NaN, angle: NaN };
          }
          render();
        };
        window.addEventListener("resize", onResize);

        return () => {
          stopWaiting();
          unregister();
          gsap.ticker.remove(tick);
          trigger?.kill();
          window.removeEventListener("resize", onResize);
          window.removeEventListener("deviceorientation", onOrientation);
          window.removeEventListener("devicemotion", onMotion);
          container.removeEventListener("pointerdown", onTap);
          container.removeEventListener("touchend", askSensors);
          container.removeEventListener("pointerdown", startScoring);
          Events.off(engine, "collisionStart", onCollision);
          io.disconnect();
          for (const type of ["mousemove", "mousedown", "mouseup"] as const) {
            container.removeEventListener(type, handlers[type]);
          }
          Composite.clear(engine.world, false);
          Engine.clear(engine);
          for (const { el } of items) el.style.transform = "";
        };
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies, revertOnUpdate: true },
  );
}

"use client";

import { type RefObject } from "react";
import Matter from "matter-js";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";
import { FINE_POINTER, MOTION_OK, matches } from "@/lib/media";
import { gravityFromOrientation, shakeKick, windowKick, type Vec, type WindowFrame } from "./physics-math";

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
  /** Moving or resizing the browser window throws the bodies around. */
  shake?: boolean;
  /** On phones, gravity follows the device tilt and a shake kicks the bodies. */
  tilt?: boolean;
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
    shake = false,
    tilt = false,
  }: PhysicsOptions = {},
  dependencies: unknown[] = [],
) {
  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Query } = Matter;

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
          const startY = spawn === "above" ? y0 - box.height - gsap.utils.random(0, box.height) : y0;
          const body = Bodies.rectangle(x0, startY, r.width, shape === "glyph" ? r.height * 0.8 : r.height, {
            restitution: 0.35,
            friction: 0.4,
            frictionAir: 0.012,
            chamfer: { radius },
          });
          if (shape === "pill") {
            // Extra rotational inertia keeps labels from landing upside down.
            Body.setInertia(body, body.inertia * 6);
          }
          Body.setAngle(body, spawn === "above" ? gsap.utils.random(-0.25, 0.25) : 0);
          Body.setAngularVelocity(body, gsap.utils.random(-0.03, 0.03));
          return { el, body, x0, y0, w: el.offsetWidth, h: el.offsetHeight };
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
        Composite.add(engine.world, [
          floor,
          left,
          right,
          ...(shake || tilt ? [ceiling] : []),
          drag,
          ...items.map((i) => i.body),
        ]);

        if (nudge) {
          gsap.delayedCall(nudge.delay, () => {
            const target = items[nudge.index]?.body;
            if (!target) return;
            Body.setVelocity(target, { x: 1.5, y: -6 });
            Body.setAngularVelocity(target, -0.08);
          });
        }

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
        // iOS (and some Chromium builds) only deliver sensor events after a
        // permission request from a user gesture; the listeners above stay
        // silent until then.
        let asked = false;
        const askSensors = () => {
          if (!tilt || asked) return;
          asked = true;
          for (const api of [window.DeviceOrientationEvent, window.DeviceMotionEvent]) {
            (api as OrientationPermission | undefined)?.requestPermission?.().catch(() => undefined);
          }
        };

        const onTap = (e: PointerEvent) => {
          if (e.pointerType === "mouse") return;
          askSensors();
          const b = container.getBoundingClientRect();
          const [hit] = Query.point(
            items.map((i) => i.body),
            { x: e.clientX - b.left, y: e.clientY - b.top },
          );
          if (hit) Body.setVelocity(hit, { x: gsap.utils.random(-8, 8), y: -18 });
        };
        if (!matches(FINE_POINTER)) container.addEventListener("pointerdown", onTap);

        const render = () => {
          for (const { el, body, x0, y0 } of items) {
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
          Engine.update(engine, Math.min(deltaMs, 1000 / 60));
          render();
        };
        gsap.ticker.add(tick);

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
          }
          render();
        };
        window.addEventListener("resize", onResize);

        return () => {
          gsap.ticker.remove(tick);
          trigger?.kill();
          window.removeEventListener("resize", onResize);
          window.removeEventListener("deviceorientation", onOrientation);
          window.removeEventListener("devicemotion", onMotion);
          container.removeEventListener("pointerdown", onTap);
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

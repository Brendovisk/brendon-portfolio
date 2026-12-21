"use client";

import { type RefObject } from "react";
import Matter from "matter-js";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";
import { FINE_POINTER, MOTION_OK, matches } from "@/lib/media";

export type PhysicsOptions = {
  selector?: string;
  shape?: "box" | "pill";
  /** "layout": bodies start where the DOM placed them. "above": they drop in from above the container. */
  spawn?: "layout" | "above";
  /** "mount": simulate right away. "enter": wait until the container scrolls into view. */
  startOn?: "mount" | "enter";
  gravity?: number;
};

const WALL = 400;

type Item = { el: HTMLElement; body: Matter.Body; x0: number; y0: number };

export function usePhysicsBodies(
  containerRef: RefObject<HTMLElement | null>,
  {
    selector = "[data-body]",
    shape = "box",
    spawn = "layout",
    startOn = "mount",
    gravity = 1.2,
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

        const floor = Bodies.rectangle(box.width / 2, box.height + WALL / 2, box.width * 4, WALL, { isStatic: true });
        const left = Bodies.rectangle(-WALL / 2, 0, WALL, box.height * 4, { isStatic: true });
        const right = Bodies.rectangle(box.width + WALL / 2, 0, WALL, box.height * 4, { isStatic: true });

        const items: Item[] = gsap.utils.toArray<HTMLElement>(selector, container).map((el) => {
          const r = el.getBoundingClientRect();
          const x0 = r.left - box.left + r.width / 2;
          const y0 = r.top - box.top + r.height / 2;
          const radius = shape === "pill" ? r.height / 2 : Math.min(r.width, r.height) * 0.12;
          const startY = spawn === "above" ? y0 - box.height - gsap.utils.random(0, box.height) : y0;
          const body = Bodies.rectangle(x0, startY, r.width, shape === "pill" ? r.height : r.height * 0.8, {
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
          return { el, body, x0, y0 };
        });

        const mouse = Mouse.create(container);
        const handlers = mouse as unknown as Record<"mousemove" | "mousedown" | "mouseup" | "mousewheel", EventListener>;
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
        Composite.add(engine.world, [floor, left, right, drag, ...items.map((i) => i.body)]);

        const onTap = (e: PointerEvent) => {
          if (e.pointerType === "mouse") return;
          const b = container.getBoundingClientRect();
          const [hit] = Query.point(items.map((i) => i.body), { x: e.clientX - b.left, y: e.clientY - b.top });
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

        const tick = (_time: number, deltaMs: number) => {
          if (!running || !visible) return;
          Engine.update(engine, Math.min(deltaMs, 1000 / 60));
          render();
        };
        gsap.ticker.add(tick);

        const onResize = () => {
          const b = container.getBoundingClientRect();
          Body.setPosition(floor, { x: b.width / 2, y: b.height + WALL / 2 });
          Body.setPosition(right, { x: b.width + WALL / 2, y: 0 });
        };
        window.addEventListener("resize", onResize);

        return () => {
          gsap.ticker.remove(tick);
          trigger?.kill();
          window.removeEventListener("resize", onResize);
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

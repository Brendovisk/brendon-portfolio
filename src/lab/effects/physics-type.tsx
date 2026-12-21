"use client";

import { useEffect, useRef } from "react";
import Matter from "matter-js";

type Props = {
  text?: string;
  color?: string;
  blockColor?: string;
  background?: string;
};

const WALL = 400;

/** Letters you can grab and throw. Each glyph is a real DOM node mirrored by a Matter.js body. */
export default function PhysicsType({
  text = "MOTION",
  color = "#8b877f",
  blockColor = "#3a3631",
  background = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint } = Matter;
    const engine = Engine.create({ gravity: { x: 0, y: 1.2 } });
    const bounds = root.getBoundingClientRect();
    const walls = [
      Bodies.rectangle(bounds.width / 2, bounds.height + WALL / 2, bounds.width * 3, WALL, { isStatic: true }),
      Bodies.rectangle(-WALL / 2, bounds.height / 2, WALL, bounds.height * 4, { isStatic: true }),
      Bodies.rectangle(bounds.width + WALL / 2, bounds.height / 2, WALL, bounds.height * 4, { isStatic: true }),
      Bodies.rectangle(bounds.width / 2, -WALL / 2, bounds.width * 3, WALL, { isStatic: true }),
    ];

    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-letter]")).map((el) => {
      const r = el.getBoundingClientRect();
      const x0 = r.left - bounds.left + r.width / 2;
      const y0 = r.top - bounds.top + r.height / 2;
      const body = Bodies.rectangle(x0, y0, r.width, r.height, {
        restitution: 0.3,
        friction: 0.4,
        chamfer: { radius: Math.min(r.width, r.height) * 0.04 },
      });
      return { el, body, x0, y0 };
    });

    const mouse = Mouse.create(root);
    // Matter's wheel and touch handlers call preventDefault, which would block page scrolling.
    const handlers = mouse as unknown as Record<"mousewheel" | "mousemove" | "mousedown" | "mouseup", EventListener>;
    root.removeEventListener("wheel", handlers.mousewheel);
    root.removeEventListener("touchmove", handlers.mousemove);
    root.removeEventListener("touchstart", handlers.mousedown);
    root.removeEventListener("touchend", handlers.mouseup);
    const drag = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, damping: 0.1 } });

    Composite.add(engine.world, [...walls, drag, ...items.map((item) => item.body)]);

    const onTap = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      for (const { body } of items) Body.setVelocity(body, { x: (Math.random() - 0.5) * 14, y: -14 });
    };
    root.addEventListener("pointerdown", onTap);

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      Engine.update(engine, Math.min(now - last, 1000 / 60));
      last = now;
      for (const { el, body, x0, y0 } of items) {
        el.style.transform = `translate3d(${body.position.x - x0}px, ${body.position.y - y0}px, 0) rotate(${body.angle}rad)`;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    // Knock the word over once so it reads as loose.
    const nudge = window.setTimeout(() => {
      const target = items[Math.floor(items.length / 2)]?.body;
      if (target) {
        Body.setVelocity(target, { x: 2, y: -9 });
        Body.setAngularVelocity(target, -0.12);
      }
    }, 900);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(nudge);
      root.removeEventListener("pointerdown", onTap);
      for (const type of ["mousemove", "mousedown", "mouseup"] as const) root.removeEventListener(type, handlers[type]);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      for (const { el } of items) el.style.transform = "";
    };
  }, [text]);

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        background,
        containerType: "inline-size",
        userSelect: "none",
      }}
    >
      <p
        aria-label={text}
        style={{
          position: "absolute",
          inset: "auto 0 0 0",
          display: "flex",
          justifyContent: "center",
          gap: "1.5cqw",
          margin: 0,
          padding: "0 4cqw",
        }}
      >
        {Array.from(text).map((char, i) => (
          <span
            key={i}
            data-letter
            aria-hidden
            style={{
              display: "grid",
              placeItems: "center",
              width: "13cqw",
              height: "16cqw",
              background: blockColor,
              color,
              fontWeight: 800,
              fontSize: "12cqw",
              lineHeight: 1,
              cursor: "grab",
              willChange: "transform",
            }}
          >
            {char === " " ? "\u00a0" : char}
          </span>
        ))}
      </p>
    </div>
  );
}

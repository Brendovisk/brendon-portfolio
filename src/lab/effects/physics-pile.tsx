"use client";

import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";

type Props = {
  tags?: string[];
  color?: string;
  tagColor?: string;
  background?: string;
};

const WALL = 400;
const TAGS = ["Next.js", "TypeScript", "React", "GSAP", "WebGL", "Three.js", "Matter.js", "Tailwind", "Node.js"];

/** Tags drop into a pile the first time they scroll into view, then stay grabbable. */
export default function PhysicsPile({
  tags = TAGS,
  color = "#8b877f",
  tagColor = "#3a3631",
  background = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint } = Matter;
    const engine = Engine.create({ gravity: { x: 0, y: 1.2 } });
    const bounds = root.getBoundingClientRect();
    const walls = [
      Bodies.rectangle(bounds.width / 2, bounds.height + WALL / 2, bounds.width * 3, WALL, { isStatic: true }),
      Bodies.rectangle(-WALL / 2, 0, WALL, bounds.height * 6, { isStatic: true }),
      Bodies.rectangle(bounds.width + WALL / 2, 0, WALL, bounds.height * 6, { isStatic: true }),
    ];

    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-tag]")).map((el) => {
      const r = el.getBoundingClientRect();
      const x0 = r.left - bounds.left + r.width / 2;
      const y0 = r.top - bounds.top + r.height / 2;
      const body = Bodies.rectangle(x0, y0 - bounds.height - Math.random() * bounds.height, r.width, r.height, {
        restitution: 0.35,
        friction: 0.5,
        chamfer: { radius: 2 },
      });
      Body.setAngle(body, (Math.random() - 0.5) * 0.5);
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

    const render = () => {
      for (const { el, body, x0, y0 } of items) {
        el.style.transform = `translate3d(${body.position.x - x0}px, ${body.position.y - y0}px, 0) rotate(${body.angle}rad)`;
      }
    };
    render();

    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      Engine.update(engine, last ? Math.min(now - last, 1000 / 60) : 1000 / 60);
      last = now;
      render();
      frame = requestAnimationFrame(loop);
    };

    // Start falling only once the pile is on screen, so the drop is seen.
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      frame = requestAnimationFrame(loop);
    });
    io.observe(root);

    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      for (const type of ["mousemove", "mousedown", "mouseup"] as const) root.removeEventListener(type, handlers[type]);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      for (const { el } of items) el.style.transform = "";
    };
  }, [tags, run]);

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
      <ul
        aria-label="Stack"
        style={{
          position: "absolute",
          inset: "auto 0 0 0",
          display: "flex",
          flexWrap: "wrap",
          alignContent: "flex-end",
          gap: "1cqw",
          margin: 0,
          padding: "0 2cqw",
          listStyle: "none",
        }}
      >
        {tags.map((tag) => (
          <li
            key={tag}
            data-tag
            style={{
              padding: "1.2cqw 2.4cqw",
              background: tagColor,
              color,
              fontWeight: 800,
              fontSize: "4.6cqw",
              lineHeight: 1,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              cursor: "grab",
              willChange: "transform",
            }}
          >
            {tag}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setRun((n) => n + 1)}
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          padding: "6px 12px",
          border: `1px solid ${color}`,
          background: "transparent",
          color,
          fontWeight: 600,
          fontSize: 14,
          lineHeight: 1,
          cursor: "pointer",
        }}
      >
        Replay
      </button>
    </div>
  );
}

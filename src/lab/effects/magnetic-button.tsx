"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = {
  label?: string;
  href?: string;
  /** How far, in px from the button's edge, the pull reaches. */
  radius?: number;
  /** Share of the pointer offset the button follows (0–1). */
  strength?: number;
  accent?: string;
  ink?: string;
  background?: string;
};

/** A button that leans toward the cursor inside a radius and springs back when it leaves. */
export default function MagneticButton({
  label = "Get in touch",
  href = "#",
  radius = 140,
  strength = 0.4,
  accent = "#e8412e",
  ink = "#141210",
  background = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLAnchorElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const button = buttonRef.current;
      const text = labelRef.current;
      if (!root || !button || !text) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const bx = gsap.quickTo(button, "x", { duration: 0.6, ease: "power3.out" });
        const by = gsap.quickTo(button, "y", { duration: 0.6, ease: "power3.out" });
        const tx = gsap.quickTo(text, "x", { duration: 0.6, ease: "power3.out" });
        const ty = gsap.quickTo(text, "y", { duration: 0.6, ease: "power3.out" });

        let attracted = false;
        const pull = (clientX: number, clientY: number) => {
          const r = button.getBoundingClientRect();
          const dx = clientX - (r.left + r.width / 2);
          const dy = clientY - (r.top + r.height / 2);
          const reach = Math.max(r.width, r.height) / 2 + radius;
          if (Math.hypot(dx, dy) < reach) {
            attracted = true;
            bx(dx * strength);
            by(dy * strength);
            // The label travels further than its button, which reads as depth.
            tx(dx * strength * 0.5);
            ty(dy * strength * 0.5);
          } else if (attracted) {
            attracted = false;
            gsap.to([button, text], { x: 0, y: 0, duration: 1.1, ease: "elastic.out(1, 0.35)" });
          }
        };

        let lastMove = 0;
        const onMove = (e: PointerEvent) => {
          lastMove = performance.now();
          pull(e.clientX, e.clientY);
        };
        root.addEventListener("pointermove", onMove);

        // With no pointer around, orbit a ghost cursor so the effect is visible at a glance.
        const pilot = (time: number) => {
          if (performance.now() - lastMove < 2000) return;
          const r = root.getBoundingClientRect();
          const b = button.getBoundingClientRect();
          pull(
            b.left + b.width / 2 + Math.cos(time * 1.3) * (b.width / 2 + radius * 0.7),
            r.top + r.height / 2 + Math.sin(time * 2.1) * radius * 0.6,
          );
        };
        gsap.ticker.add(pilot);

        return () => {
          root.removeEventListener("pointermove", onMove);
          gsap.ticker.remove(pilot);
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [radius, strength], revertOnUpdate: true },
  );

  return (
    <div
      ref={rootRef}
      style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", background, overflow: "hidden" }}
    >
      <a
        ref={buttonRef}
        href={href}
        style={{
          display: "inline-grid",
          placeItems: "center",
          padding: "1.1em 2.2em",
          background: accent,
          color: ink,
          fontWeight: 800,
          fontSize: "clamp(18px, 3vw, 32px)",
          textDecoration: "none",
          willChange: "transform",
        }}
      >
        <span ref={labelRef} style={{ display: "inline-block" }}>
          {label}
        </span>
      </a>
    </div>
  );
}

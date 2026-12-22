"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = {
  title?: string;
  subtitle?: string;
  /** Maximum tilt in degrees. */
  maxTilt?: number;
  card?: string;
  ink?: string;
  background?: string;
};

/** A card that turns toward the pointer, with layers at different depths and a glare that follows. */
export default function TiltCard({
  title = "Brendon Franco",
  subtitle = "Software Engineer",
  maxTilt = 16,
  card = "#e8412e",
  ink = "#141210",
  background = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const el = cardRef.current;
      const glare = glareRef.current;
      if (!root || !el || !glare) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(el, { transformPerspective: 900 });
        const rx = gsap.quickTo(el, "rotationX", { duration: 0.7, ease: "power3.out" });
        const ry = gsap.quickTo(el, "rotationY", { duration: 0.7, ease: "power3.out" });
        const gx = gsap.quickTo(glare, "xPercent", { duration: 0.7, ease: "power3.out" });
        const gy = gsap.quickTo(glare, "yPercent", { duration: 0.7, ease: "power3.out" });

        /** u and v run from -1 to 1 across the card. */
        const aim = (u: number, v: number) => {
          rx(-v * maxTilt);
          ry(u * maxTilt);
          gx(u * 40);
          gy(v * 40);
        };
        const fromPointer = (clientX: number, clientY: number) => {
          const r = el.getBoundingClientRect();
          aim(
            gsap.utils.clamp(-1, 1, ((clientX - r.left) / r.width) * 2 - 1),
            gsap.utils.clamp(-1, 1, ((clientY - r.top) / r.height) * 2 - 1),
          );
        };

        let lastMove = 0;
        const onMove = (e: PointerEvent) => {
          lastMove = performance.now();
          fromPointer(e.clientX, e.clientY);
        };
        const onLeave = () => aim(0, 0);
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);

        // With no pointer around, sway the card so the depth reads at a glance.
        const pilot = (time: number) => {
          if (performance.now() - lastMove < 2000) return;
          aim(Math.sin(time * 0.8) * 0.8, Math.cos(time * 1.1) * 0.6);
        };
        gsap.ticker.add(pilot);

        return () => {
          root.removeEventListener("pointermove", onMove);
          root.removeEventListener("pointerleave", onLeave);
          gsap.ticker.remove(pilot);
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [maxTilt], revertOnUpdate: true },
  );

  return (
    <div
      ref={rootRef}
      style={{
        display: "grid",
        placeItems: "center",
        width: "100%",
        height: "100%",
        background,
        overflow: "hidden",
        containerType: "size",
      }}
    >
      <div
        ref={cardRef}
        style={{
          position: "relative",
          width: "min(70cqw, 105cqh)",
          aspectRatio: "1.6",
          background: card,
          color: ink,
          overflow: "hidden",
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
      >
        <div style={{ position: "absolute", inset: "6%", border: `2px solid ${ink}`, transform: "translateZ(20px)" }} />
        <p
          style={{
            position: "absolute",
            left: "10%",
            bottom: "12%",
            margin: 0,
            fontWeight: 800,
            fontSize: "min(7cqw, 10cqh)",
            lineHeight: 0.9,
            textTransform: "uppercase",
            transform: "translateZ(60px)",
          }}
        >
          {title}
          <span
            style={{ display: "block", marginTop: "0.4em", fontWeight: 600, fontSize: "0.38em", textTransform: "none" }}
          >
            {subtitle}
          </span>
        </p>
        <div
          ref={glareRef}
          aria-hidden
          style={{
            position: "absolute",
            inset: "-50%",
            background: "radial-gradient(circle at center, rgba(255,255,255,0.35), transparent 45%)",
            mixBlendMode: "soft-light",
            pointerEvents: "none",
          }}
        />
      </div>
    </div>
  );
}

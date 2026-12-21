"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = {
  text?: string;
  hidden?: string;
  /** Spotlight radius in px, at rest. */
  radius?: number;
  base?: string;
  baseText?: string;
  reveal?: string;
  revealText?: string;
};

/** Two stacked layers; a circular mask under the pointer uncovers the top one. Press to widen it. */
export default function SpotlightReveal({
  text = "Made to\nlook\nsimple",
  hidden = "Hard to\nmake\nsimple",
  radius = 110,
  base = "#141210",
  baseText = "#3a3631",
  reveal = "#e8412e",
  revealText = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const top = topRef.current;
      if (!root || !top) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const spot = { x: -999, y: -999, r: radius };
        const paint = () => {
          top.style.setProperty("--x", `${spot.x}px`);
          top.style.setProperty("--y", `${spot.y}px`);
          top.style.setProperty("--r", `${spot.r}px`);
        };
        const toX = gsap.quickTo(spot, "x", { duration: 0.5, ease: "power3.out", onUpdate: paint });
        const toY = gsap.quickTo(spot, "y", { duration: 0.5, ease: "power3.out", onUpdate: paint });
        const move = (x: number, y: number) => {
          if (spot.x < -900) {
            spot.x = x;
            spot.y = y;
          }
          toX(x);
          toY(y);
        };

        let lastMove = 0;
        const onMove = (e: PointerEvent) => {
          lastMove = performance.now();
          const r = root.getBoundingClientRect();
          move(e.clientX - r.left, e.clientY - r.top);
        };
        const grow = () => gsap.to(spot, { r: radius * 2.6, duration: 0.6, ease: "expo.out", onUpdate: paint });
        const shrink = () => gsap.to(spot, { r: radius, duration: 0.8, ease: "expo.out", onUpdate: paint });
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerdown", grow);
        window.addEventListener("pointerup", shrink);

        // With no pointer around, sweep the light so the hidden line shows at a glance.
        const pilot = (time: number) => {
          if (performance.now() - lastMove < 2000) return;
          const r = root.getBoundingClientRect();
          move(
            r.width / 2 + Math.sin(time * 0.7) * r.width * 0.36,
            r.height / 2 + Math.cos(time * 1.1) * r.height * 0.18,
          );
        };
        gsap.ticker.add(pilot);

        return () => {
          root.removeEventListener("pointermove", onMove);
          root.removeEventListener("pointerdown", grow);
          window.removeEventListener("pointerup", shrink);
          gsap.ticker.remove(pilot);
          top.style.removeProperty("--x");
          top.style.removeProperty("--y");
          top.style.removeProperty("--r");
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [radius], revertOnUpdate: true },
  );

  const layer = {
    position: "absolute",
    inset: 0,
    display: "grid",
    placeItems: "center",
    padding: "8cqw",
    margin: 0,
    fontWeight: 800,
    fontSize: "12cqw",
    lineHeight: 0.92,
    textAlign: "center",
    textTransform: "uppercase",
    // Line breaks come from the text, so both layers break in the same places.
    whiteSpace: "pre-line",
  } as const;

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        containerType: "inline-size",
        cursor: "crosshair",
      }}
    >
      <p style={{ ...layer, background: base, color: baseText }}>{text}</p>
      <div
        ref={topRef}
        aria-hidden
        style={{
          ...layer,
          background: reveal,
          color: revealText,
          // Without motion the mask variables are never set, so the whole top layer stays hidden.
          maskImage:
            "radial-gradient(circle var(--r, 0px) at var(--x, -999px) var(--y, -999px), #000 98%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(circle var(--r, 0px) at var(--x, -999px) var(--y, -999px), #000 98%, transparent 100%)",
        }}
      >
        {hidden}
      </div>
      <p style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{hidden}</p>
    </div>
  );
}

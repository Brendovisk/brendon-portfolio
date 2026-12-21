"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const GROW = 2.6;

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

/**
 * Two stacked layers; a round window under the pointer uncovers the top one. Press to widen it.
 * The window moves and grows by transform, with the layer counter-moved inside it, so it never repaints.
 */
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
  const windowRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const lens = windowRef.current;
      const top = topRef.current;
      if (!root || !lens || !top) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const spot = { x: -999, y: -999, r: radius };
        const max = radius * GROW;
        const fit = () => {
          top.style.width = `${root.clientWidth}px`;
          top.style.height = `${root.clientHeight}px`;
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(root);
        const paint = () => {
          // The window is scaled about its centre; the layer inside undoes that so it stays put.
          const s = Math.max(spot.r, 0.01) / max;
          lens.style.transform = `translate(${spot.x - max}px, ${spot.y - max}px) scale(${s})`;
          top.style.transform = `translate(${max - spot.x / s}px, ${max - spot.y / s}px) scale(${1 / s})`;
          lens.style.visibility = spot.x < -900 ? "hidden" : "visible";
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
        const grow = () => gsap.to(spot, { r: max, duration: 0.6, ease: "expo.out", onUpdate: paint });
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
          ro.disconnect();
          lens.style.transform = "";
          lens.style.visibility = "hidden";
          for (const prop of ["width", "height", "transform"]) top.style.removeProperty(prop);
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
        ref={windowRef}
        aria-hidden
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: radius * GROW * 2,
          height: radius * GROW * 2,
          borderRadius: "50%",
          overflow: "hidden",
          willChange: "transform",
          // Without motion the window is never placed, so the top layer stays hidden.
          visibility: "hidden",
        }}
      >
        <div
          ref={topRef}
          style={{
            ...layer,
            inset: "auto",
            top: 0,
            left: 0,
            transformOrigin: "0 0",
            willChange: "transform",
            background: reveal,
            color: revealText,
          }}
        >
          {hidden}
        </div>
      </div>
      <p style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{hidden}</p>
    </div>
  );
}

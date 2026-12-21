"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = {
  /** Image URLs to cycle through. Defaults to generated posters. */
  images?: string[];
  /** Distance in px the pointer travels between prints. */
  stride?: number;
  background?: string;
};

const POSTERS = [
  ["#e8412e", "#141210", "A"],
  ["#3a3631", "#ecebe7", "B"],
  ["#ecebe7", "#141210", "C"],
  ["#8b877f", "#141210", "D"],
  ["#141210", "#e8412e", "E"],
  ["#e8412e", "#ecebe7", "F"],
].map(
  ([bg, fg, glyph]) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380"><rect width="300" height="380" fill="${bg}"/><rect x="18" y="18" width="264" height="344" fill="none" stroke="${fg}" stroke-width="3"/><text x="150" y="275" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="260" fill="${fg}">${glyph}</text></svg>`,
    )}`,
);

const POOL = 14;

/** Prints that drop under the cursor every `stride` px, then sink and fade. */
export default function ImageTrail({ images = POSTERS, stride = 70, background = "#141210" }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const prints = gsap.utils.toArray<HTMLImageElement>("[data-print]", root);
        let next = 0;
        let z = 1;
        let last: { x: number; y: number } | null = null;

        const drop = (x: number, y: number) => {
          if (last && Math.hypot(x - last.x, y - last.y) < stride) return;
          last = { x, y };
          const img = prints[next];
          next = (next + 1) % prints.length;
          img.src = images[(z - 1) % images.length];
          gsap.killTweensOf(img);
          gsap.set(img, {
            x,
            y,
            xPercent: -50,
            yPercent: -50,
            zIndex: z++,
            opacity: 1,
            scale: 0.4,
            rotate: gsap.utils.random(-10, 10),
          });
          gsap
            .timeline()
            .to(img, { scale: 1, duration: 0.45, ease: "expo.out" })
            .to(img, { y: y + 60, scale: 0.6, opacity: 0, duration: 0.8, ease: "power2.in" }, 0.55);
        };

        let lastMove = 0;
        const onMove = (e: PointerEvent) => {
          lastMove = performance.now();
          const r = root.getBoundingClientRect();
          drop(e.clientX - r.left, e.clientY - r.top);
        };
        root.addEventListener("pointermove", onMove);

        // With no pointer around, trace a figure eight so the trail shows at a glance.
        const pilot = (time: number) => {
          if (performance.now() - lastMove < 2000) return;
          const r = root.getBoundingClientRect();
          drop(
            r.width / 2 + Math.sin(time * 0.9) * r.width * 0.32,
            r.height / 2 + Math.sin(time * 1.8) * r.height * 0.22,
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
    { scope: rootRef, dependencies: [images.join(), stride], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background }}>
      {Array.from({ length: POOL }, (_, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- pooled decorative prints, swapped imperatively
        <img
          key={i}
          data-print
          alt=""
          src={images[i % images.length]}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "clamp(90px, 16%, 200px)",
            aspectRatio: "300 / 380",
            objectFit: "cover",
            opacity: 0,
            pointerEvents: "none",
            willChange: "transform, opacity",
          }}
        />
      ))}
    </div>
  );
}

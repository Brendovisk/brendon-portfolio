"use client";

import { useRef } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, Observer);

type Props = {
  rows?: [string[], string[]];
  /** Resting speed in px per second. */
  speed?: number;
  color?: string;
  accent?: string;
  background?: string;
};

const ROWS: [string[], string[]] = [
  ["Motion", "Physics", "WebGL", "Shaders", "Type"],
  ["Precise", "Fast", "Reliable", "Accessible", "Crafted"],
];

/** Two endless rows running opposite ways; scroll speed pushes them faster and leans them over. */
export default function VelocityMarquee({
  rows = ROWS,
  speed = 80,
  color = "#ecebe7",
  accent = "#e8412e",
  background = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tracks = gsap.utils.toArray<HTMLElement>("[data-track]", root);
        const offsets = tracks.map(() => 0);
        const skew = gsap.quickTo(tracks, "skewX", { duration: 0.4, ease: "power3.out" });
        let boost = 0;

        // Scroll and swipe both feed the boost, so it works in a page and inside a fixed overlay.
        const observer = Observer.create({
          target: window,
          type: "wheel,touch,scroll",
          onChangeY: (self) => {
            boost = gsap.utils.clamp(-3000, 3000, self.velocityY);
          },
        });

        const tick = (_time: number, deltaMs: number) => {
          const dt = deltaMs / 1000;
          boost *= Math.pow(0.04, dt);
          skew(gsap.utils.clamp(-14, 14, boost / -120));
          tracks.forEach((track, i) => {
            // Each track holds the row twice, so wrapping at half its width is seamless.
            const half = track.scrollWidth / 2;
            const direction = i % 2 === 0 ? -1 : 1;
            offsets[i] = gsap.utils.wrap(-half, 0, offsets[i] + direction * (speed + Math.abs(boost) * 0.6) * dt);
            gsap.set(track, { x: offsets[i] });
          });
        };
        gsap.ticker.add(tick);

        return () => {
          observer.kill();
          gsap.ticker.remove(tick);
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [speed, rows.flat().join()], revertOnUpdate: true },
  );

  const row = (words: string[], copy: number) =>
    words.map((word) => (
      <span
        key={`${copy}-${word}`}
        style={{ display: "inline-flex", alignItems: "center", gap: "0.35em", paddingRight: "0.35em" }}
      >
        {word}
        <span aria-hidden style={{ width: "0.22em", height: "0.22em", background: accent }} />
      </span>
    ));

  return (
    <div
      ref={rootRef}
      style={{
        display: "grid",
        alignContent: "center",
        gap: "2cqw",
        width: "100%",
        height: "100%",
        background,
        color,
        overflow: "hidden",
        containerType: "inline-size",
      }}
    >
      {rows.map((words, i) => (
        <div key={i} aria-label={words.join(", ")} role="marquee" style={{ overflow: "hidden" }}>
          <div
            data-track
            aria-hidden
            style={{
              display: "inline-flex",
              whiteSpace: "nowrap",
              fontWeight: 800,
              fontSize: "11cqw",
              lineHeight: 1,
              textTransform: "uppercase",
              willChange: "transform",
              color: i % 2 === 0 ? color : "transparent",
              WebkitTextStroke: i % 2 === 0 ? undefined : `0.02em ${color}`,
            }}
          >
            {row(words, 0)}
            {row(words, 1)}
          </div>
        </div>
      ))}
    </div>
  );
}

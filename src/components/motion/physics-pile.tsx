"use client";

import { useCallback, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { MOTION_OK } from "@/lib/media";
import { usePhysicsBodies, type PhysicsOptions } from "./use-physics-bodies";

type Props = {
  items: readonly string[];
  label: string;
  shape?: PhysicsOptions["shape"];
  /** Hangs a hoop from the container's right edge (give it a right border as the post) to throw the items through. */
  hoop?: boolean;
  className?: string;
  itemClassName?: string;
  /** Classes for the hoop, which is sized in `em`: set its font size to the items' to fit them. */
  hoopClassName?: string;
};

// A side view of a hoop in a 100 × 50 box: the rim as a flat ellipse, and a net of diamonds that
// tapers as it hangs, every other row offset by half a mesh, ending in an open scalloped hem.
const RIM = { cx: 50, cy: 5, rx: 48, ry: 4 };
const NET_ROWS = 6;
const NET_COLS = 7;
const netPoint = (row: number, u: number) => {
  const t = row / NET_ROWS;
  const half = RIM.rx * (1 - 0.4 * t ** 0.85);
  const x = RIM.cx + (u * 2 - 1) * half;
  const y = RIM.cy + t * 42 + (row === 0 ? Math.sin(u * Math.PI) * RIM.ry : 0);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
};
const NET_STEP = 0.5 / (NET_COLS - 1);
const NET_MESH = Array.from({ length: NET_ROWS }, (_, row) =>
  Array.from({ length: NET_COLS - (row % 2) }, (_, i) => {
    const u = (i + (row % 2) / 2) / (NET_COLS - 1);
    return [u - NET_STEP, u + NET_STEP]
      .filter((v) => v >= -1e-6 && v <= 1 + 1e-6)
      .map((v) => `M${netPoint(row, u)}L${netPoint(row + 1, v)}`)
      .join("");
  }).join(""),
).join("");
const NET_SIDES = [0, 1]
  .map((u) => `M${Array.from({ length: NET_ROWS + 1 }, (_, row) => netPoint(row, u)).join("L")}`)
  .join("");
const NET_PATH = NET_MESH + NET_SIDES;

export function PhysicsPile({
  items,
  label,
  shape = "pill",
  hoop = false,
  className,
  itemClassName,
  hoopClassName,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [basket, setBasket] = useState<{ points: number; n: number } | null>(null);

  const onScore = useCallback((points: number) => {
    setScore((s) => s + points);
    setBasket((b) => ({ points, n: (b?.n ?? 0) + 1 }));
  }, []);

  usePhysicsBodies(
    containerRef,
    {
      shape,
      spawn: "above",
      startOn: "enter",
      hoop: hoop ? { onScore } : undefined,
    },
    [items.join(), shape, hoop],
  );

  useGSAP(
    () => {
      if (!basket) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          "[data-hoop-net]",
          { scaleY: 1.45, scaleX: 0.82, transformOrigin: "50% 0%" },
          {
            scaleY: 1,
            scaleX: 1,
            duration: 1.1,
            ease: "elastic.out(1, 0.35)",
            overwrite: true,
          },
        );
        gsap.fromTo(
          "[data-hoop-flash]",
          { opacity: 1 },
          { opacity: 0, duration: 0.9, ease: "power2.in", overwrite: true },
        );
        gsap.fromTo(
          "[data-hoop-pop]",
          { opacity: 1, yPercent: 0, scale: 0.6 },
          {
            yPercent: -70,
            scale: 1,
            duration: 1.2,
            ease: "power2.out",
            overwrite: true,
          },
        );
        gsap.to("[data-hoop-pop]", {
          opacity: 0,
          delay: 0.6,
          duration: 0.6,
          ease: "power1.in",
        });
      });
    },
    { scope: containerRef, dependencies: [basket] },
  );

  return (
    <div ref={containerRef} className={cn("relative overflow-hidden select-none", className)}>
      <ul aria-label={label} className="flex h-full flex-wrap content-end gap-2">
        {items.map((item) => (
          <li
            key={item}
            data-body
            className={cn(
              "cursor-grab rounded-full border border-foreground/30 bg-background px-5 py-2.5 whitespace-nowrap will-change-transform active:cursor-grabbing",
              itemClassName,
            )}
          >
            {item}
          </li>
        ))}
      </ul>

      {hoop && (
        <>
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-[max(22%,2.4em)] right-0 z-10 w-[6.1em] pr-[0.6em] text-2xl text-lead motion-reduce:hidden",
              hoopClassName,
            )}
          >
            <div className="absolute top-0 right-0 h-1.5 w-[0.6em] bg-current" />
            {score > 0 && (
              <span className="absolute -top-[1.1em] right-[0.3em] font-condensed text-[0.6em] leading-none font-extrabold tabular-nums">
                {String(score).padStart(2, "0")}
              </span>
            )}
            <div data-hoop-rim className="h-1.5" />
            <svg
              viewBox="0 0 100 50"
              preserveAspectRatio="none"
              className="absolute top-[-0.24em] left-0 h-[2.8em] w-full overflow-visible"
              fill="none"
              stroke="currentColor"
            >
              <path
                d={`M${RIM.cx - RIM.rx} ${RIM.cy}A${RIM.rx} ${RIM.ry} 0 0 1 ${RIM.cx + RIM.rx} ${RIM.cy}`}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
              <g data-hoop-net>
                <path d={NET_PATH} strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
              </g>
              <path
                d={`M${RIM.cx - RIM.rx} ${RIM.cy}A${RIM.rx} ${RIM.ry} 0 0 0 ${RIM.cx + RIM.rx} ${RIM.cy}`}
                strokeWidth={6}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <ellipse
                data-hoop-flash
                {...{ cx: RIM.cx, cy: RIM.cy, rx: RIM.rx, ry: RIM.ry }}
                strokeWidth={6}
                vectorEffect="non-scaling-stroke"
                className="text-stock opacity-0"
              />
            </svg>
            <span
              data-hoop-pop
              className="absolute -top-[0.5em] right-full mr-[0.3em] origin-right font-condensed text-[1.3em] leading-none font-extrabold whitespace-nowrap text-stock uppercase opacity-0"
            >
              {basket?.points === 3 ? "Swish +3" : "+2"}
            </span>
          </div>
          <p aria-live="polite" className="sr-only">
            {basket ? `${basket.points} points. Score ${score}.` : ""}
          </p>
        </>
      )}
    </div>
  );
}

"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { MOTION_OK } from "@/lib/media";

export function spotRadius(width: number): number {
  return gsap.utils.clamp(80, 170, width * 0.1);
}

type Props = {
  children: ReactNode;
  /** A copy of `children` without ids, which would otherwise be duplicated. */
  reveal: ReactNode;
  className?: string;
  revealClassName?: string;
};

export function SpotlightReveal({ children, reveal, className, revealClassName }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const lens = lensRef.current;
      if (!root || !lens) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const spot = { x: 0, y: 0, r: 0 };
        const paint = () => {
          lens.style.setProperty("--x", `${spot.x}px`);
          lens.style.setProperty("--y", `${spot.y}px`);
          lens.style.setProperty("--r", `${spot.r}px`);
        };
        const toX = gsap.quickTo(spot, "x", { duration: 0.45, ease: "power3.out", onUpdate: paint });
        const toY = gsap.quickTo(spot, "y", { duration: 0.45, ease: "power3.out", onUpdate: paint });
        const size = (scale: number, duration: number) =>
          gsap.to(spot, {
            r: spotRadius(root.clientWidth) * scale,
            duration,
            ease: "expo.out",
            overwrite: "auto",
            onUpdate: paint,
          });
        const local = (e: PointerEvent) => {
          const box = root.getBoundingClientRect();
          return { x: e.clientX - box.left, y: e.clientY - box.top };
        };
        const jump = (e: PointerEvent) => {
          const { x, y } = local(e);
          spot.x = x;
          spot.y = y;
          toX(x, x);
          toY(y, y);
          paint();
        };

        const onEnter = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          jump(e);
          size(1, 0.6);
        };
        const onMove = (e: PointerEvent) => {
          const { x, y } = local(e);
          toX(x);
          toY(y);
        };
        const onLeave = (e: PointerEvent) => {
          if (e.pointerType === "mouse") size(0, 0.5);
        };
        const onDown = (e: PointerEvent) => {
          if (e.pointerType === "mouse") {
            size(2.6, 0.6);
            return;
          }
          jump(e);
          size(1.4, 0.5);
        };
        const onUp = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") size(0, 0.6);
          else if (spot.r > 0) size(root.matches(":hover") ? 1 : 0, 0.8);
        };

        root.addEventListener("pointerenter", onEnter);
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);
        root.addEventListener("pointerdown", onDown);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);

        return () => {
          root.removeEventListener("pointerenter", onEnter);
          root.removeEventListener("pointermove", onMove);
          root.removeEventListener("pointerleave", onLeave);
          root.removeEventListener("pointerdown", onDown);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          gsap.killTweensOf(spot);
          lens.style.removeProperty("--x");
          lens.style.removeProperty("--y");
          lens.style.removeProperty("--r");
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} data-spotlight className={cn("relative", className)}>
      {children}
      <div
        ref={lensRef}
        aria-hidden
        inert
        data-lens
        className={cn(
          "pointer-events-none absolute inset-0 select-none",
          "[clip-path:circle(var(--r,0px)_at_var(--x,0px)_var(--y,0px))]",
          className,
          revealClassName,
        )}
      >
        {reveal}
      </div>
    </div>
  );
}

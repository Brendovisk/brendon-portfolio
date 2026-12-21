"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { MOTION_OK } from "@/lib/media";

export function spotRadius(width: number): number {
  return gsap.utils.clamp(80, 170, width * 0.1);
}

/** How far the lens can open, as a multiple of its resting radius (while pressed). */
export const MAX_SCALE = 2.6;
export const TOUCH_DELAY = 0.15;

/**
 * Transforms for a round window of radius `max` showing a lens of radius `r` at (x, y), and for
 * the content inside it, counter-moved and counter-scaled so it stays put under the window.
 */
export function lensTransforms(x: number, y: number, r: number, max: number) {
  const s = r / max;
  return {
    window: `translate(${x - max}px, ${y - max}px) scale(${s})`,
    content: `translate(${max - x / s}px, ${max - y / s}px) scale(${1 / s})`,
  };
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
  const windowRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const lens = windowRef.current;
      const content = contentRef.current;
      if (!root || !lens || !content) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const spot = { x: 0, y: 0, r: 0 };
        let max = 1;
        const measure = () => {
          max = spotRadius(root.clientWidth) * MAX_SCALE;
          lens.style.width = lens.style.height = `${max * 2}px`;
          content.style.width = `${root.clientWidth}px`;
          content.style.height = `${root.clientHeight}px`;
        };
        // Moving and sizing the lens are transforms only, so following the pointer never repaints.
        const paint = () => {
          const open = spot.r > 0.5;
          lens.style.visibility = open ? "visible" : "hidden";
          if (!open) return;
          const t = lensTransforms(spot.x, spot.y, spot.r, max);
          lens.style.transform = t.window;
          content.style.transform = t.content;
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
          measure();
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
        let touchOpen: gsap.core.Tween | null = null;
        const onDown = (e: PointerEvent) => {
          if (e.pointerType === "mouse") {
            size(MAX_SCALE, 0.6);
            return;
          }
          // A scroll gesture starts as a touch too; the browser cancels it within this delay, so only a press opens the lens.
          touchOpen = gsap.delayedCall(TOUCH_DELAY, () => {
            measure();
            jump(e);
            size(1.4, 0.5);
          });
        };
        const onUp = (e: PointerEvent) => {
          touchOpen?.kill();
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
          touchOpen?.kill();
          gsap.killTweensOf(spot);
          for (const el of [lens, content]) {
            for (const prop of ["width", "height", "transform", "visibility"]) el.style.removeProperty(prop);
          }
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} data-spotlight className={cn("relative overflow-hidden", className)}>
      {children}
      <div
        ref={windowRef}
        aria-hidden
        inert
        data-lens
        className="pointer-events-none invisible absolute top-0 left-0 overflow-hidden rounded-full will-change-transform select-none"
      >
        <div ref={contentRef} className={cn("origin-top-left will-change-transform", className, revealClassName)}>
          {reveal}
        </div>
      </div>
    </div>
  );
}

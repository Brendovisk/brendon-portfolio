"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { usePhysicsBodies, type PhysicsOptions } from "./use-physics-bodies";

type Props = {
  text: string;
  className?: string;
  letterClassName?: string;
  shape?: PhysicsOptions["shape"];
  /** Index of the letter that hops once after load; it also gets `data-loose` for a static tilt. */
  loose?: number;
  shake?: PhysicsOptions["shake"];
  tilt?: PhysicsOptions["tilt"];
};

export function PhysicsLetters({
  text,
  className,
  letterClassName,
  shape = "glyph",
  loose,
  shake = false,
  tilt = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  usePhysicsBodies(
    containerRef,
    { shape, spawn: "layout", shake, tilt, nudge: loose === undefined ? undefined : { index: loose, delay: 2.6 } },
    [text, shape, loose, shake, tilt],
  );

  return (
    <div ref={containerRef} className={cn("relative overflow-hidden select-none", className)}>
      <p aria-label={text} className="flex h-full flex-wrap items-end">
        {Array.from(text).map((char, i) => (
          <span
            key={i}
            data-body
            data-loose={i === loose || undefined}
            aria-hidden
            className={cn(
              "inline-block cursor-grab will-change-transform active:cursor-grabbing",
              letterClassName,
            )}
          >
            {char === " " ? "\u00a0" : char}
          </span>
        ))}
      </p>
    </div>
  );
}

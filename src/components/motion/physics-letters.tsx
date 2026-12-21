"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { usePhysicsBodies } from "./use-physics-bodies";

type Props = {
  text: string;
  className?: string;
};

export function PhysicsLetters({ text, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  usePhysicsBodies(containerRef, { shape: "box", spawn: "layout" }, [text]);

  return (
    <div ref={containerRef} className={cn("relative overflow-hidden select-none", className)}>
      <p aria-label={text} className="flex flex-wrap">
        {Array.from(text).map((char, i) => (
          <span
            key={i}
            data-body
            aria-hidden
            className="inline-block cursor-grab will-change-transform active:cursor-grabbing"
          >
            {char === " " ? "\u00a0" : char}
          </span>
        ))}
      </p>
    </div>
  );
}

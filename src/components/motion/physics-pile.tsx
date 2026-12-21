"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { usePhysicsBodies } from "./use-physics-bodies";

type Props = {
  items: string[];
  label: string;
  className?: string;
};

export function PhysicsPile({ items, label, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  usePhysicsBodies(containerRef, { shape: "pill", spawn: "above", startOn: "enter" }, [items.join()]);

  return (
    <div ref={containerRef} className={cn("relative overflow-hidden select-none", className)}>
      <ul aria-label={label} className="flex h-full flex-wrap content-end gap-2">
        {items.map((item) => (
          <li
            key={item}
            data-body
            className="cursor-grab rounded-full border border-foreground/30 bg-background px-5 py-2.5 whitespace-nowrap will-change-transform active:cursor-grabbing"
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

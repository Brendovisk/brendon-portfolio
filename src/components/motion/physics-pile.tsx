"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { usePhysicsBodies, type PhysicsOptions } from "./use-physics-bodies";

type Props = {
  items: readonly string[];
  label: string;
  shape?: PhysicsOptions["shape"];
  className?: string;
  itemClassName?: string;
};

export function PhysicsPile({ items, label, shape = "pill", className, itemClassName }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  usePhysicsBodies(containerRef, { shape, spawn: "above", startOn: "enter" }, [items.join(), shape]);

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
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { EFFECT_COMPONENTS } from "@/lab/components";
import { cn } from "@/lib/cn";

type Props = {
  slug: string;
  /** Mount immediately and keep mounted, for a single focused preview. */
  eager?: boolean;
  className?: string;
};

/**
 * Mounts the effect only while it is near the viewport. A gallery of WebGL
 * previews would otherwise exceed the browser's live context limit.
 */
export function LivePreview({ slug, eager = false, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(eager);
  const Effect = EFFECT_COMPONENTS[slug];

  useEffect(() => {
    if (eager || !ref.current) return;
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [eager]);

  return (
    <div ref={ref} data-preview={near ? "live" : "idle"} className={cn("relative overflow-hidden bg-ink", className)}>
      {near && Effect ? <Effect /> : null}
    </div>
  );
}

"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { MOTION_OK, REDUCED_MOTION } from "@/lib/media";

export function ReadingProgress() {
  const rule = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const article = rule.current?.closest("article");
      const header = article?.querySelector("header");
      if (!article || !header) return;

      // Measured from the header, which doesn't move, since a stuck rule reports where it's stuck.
      const track = (scrub: true | number) =>
        gsap.fromTo(
          fill.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { trigger: header, start: "bottom top", endTrigger: article, end: "bottom bottom", scrub },
          },
        );

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => track(0.3));
      mm.add(REDUCED_MOTION, () => track(true));
    },
    { scope: rule },
  );

  return (
    <div ref={rule} aria-hidden data-reading-progress className="sticky top-0 z-10 h-[10px] bg-lead md:h-[14px]">
      {/* Not Tailwind's scale-x-0: that sets `scale`, which would multiply with the transform GSAP writes. */}
      <div ref={fill} className="h-full origin-left bg-stock" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}

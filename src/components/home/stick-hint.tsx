"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { FINE_POINTER, MOTION_OK, REDUCED_MOTION } from "@/lib/media";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/cn";

/** Tells visitors the composing stick reacts to the window (desktop) or to tilting (phones). */
export function StickHint({ className }: { className?: string }) {
  const rootRef = useRef<HTMLParagraphElement>(null);
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  const finePointer = useMediaQuery(FINE_POINTER);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({ repeat: -1, repeatDelay: 2.2, delay: 3 })
          .to("[data-hint-icon]", {
            x: -4,
            rotation: -8,
            duration: 0.09,
            ease: "power1.inOut",
          })
          .to("[data-hint-icon]", {
            x: 4,
            rotation: 8,
            duration: 0.09,
            ease: "power1.inOut",
            repeat: 3,
            yoyo: true,
          })
          .to("[data-hint-icon]", {
            x: 0,
            rotation: 0,
            duration: 0.12,
            ease: "power2.out",
          });
      });
      return () => mm.revert();
    },
    {
      scope: rootRef,
      dependencies: [finePointer, reducedMotion],
      revertOnUpdate: true,
    },
  );

  if (reducedMotion) return null;

  return (
    <p
      ref={rootRef}
      className={cn("pointer-events-none flex items-center gap-2 text-sm text-lead md:gap-3 md:text-base", className)}
    >
      <svg
        data-hint-icon
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        className="h-5 w-5 md:h-6 md:w-6"
      >
        {finePointer ? (
          <>
            <rect x="2.5" y="4.5" width="19" height="15" />
            <path d="M2.5 8.5h19" />
            <path d="M15 15.5l4 0m0 0l-1.6-1.6m1.6 1.6l-1.6 1.6M9 15.5l-4 0m0 0l1.6-1.6M5 15.5l1.6 1.6" />
          </>
        ) : (
          <>
            <rect x="7" y="2.5" width="10" height="19" rx="2" />
            <path d="M11 18.5h2" />
          </>
        )}
      </svg>
      {finePointer ? "Grab a letter, or shake the window" : "Tap, then tilt your phone"}
    </p>
  );
}

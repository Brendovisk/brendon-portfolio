"use client";

import { useEffect, useMemo } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import type Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { REDUCED_MOTION } from "@/lib/media";
import { useMediaQuery } from "@/lib/use-media-query";
import { scrollState } from "@/lib/scroll-state";

function GsapDriver() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;

    const onScroll = (instance: Lenis) => {
      scrollState.velocity = instance.velocity;
      ScrollTrigger.update();
    };
    // Lenis only emits while moving, so velocity has to be zeroed by hand.
    const update = (time: number) => {
      lenis.raf(time * 1000);
      if (!lenis.isScrolling) scrollState.velocity = 0;
    };
    lenis.on("scroll", onScroll);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(update);
    };
  }, [lenis]);

  return null;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  // allowNestedScroll hands wheel and touch to any scrollable element under the pointer (code panels, overlays).
  const options = useMemo(
    () => ({ autoRaf: false, lerp: 0.1, smoothWheel: !reducedMotion, allowNestedScroll: true }),
    [reducedMotion],
  );

  return (
    <ReactLenis root options={options}>
      <GsapDriver />
      {children}
    </ReactLenis>
  );
}

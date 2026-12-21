"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

// Effects only run in the browser and pull in heavy libraries, so each one loads on demand.
export const EFFECT_COMPONENTS: Record<string, ComponentType> = {
  "physics-type": dynamic(() => import("./effects/physics-type"), { ssr: false }),
  "physics-pile": dynamic(() => import("./effects/physics-pile"), { ssr: false }),
  "magnetic-button": dynamic(() => import("./effects/magnetic-button"), { ssr: false }),
  "image-trail": dynamic(() => import("./effects/image-trail"), { ssr: false }),
  "spotlight-reveal": dynamic(() => import("./effects/spotlight-reveal"), { ssr: false }),
  "tilt-card": dynamic(() => import("./effects/tilt-card"), { ssr: false }),
  "text-scramble": dynamic(() => import("./effects/text-scramble"), { ssr: false }),
  "split-reveal": dynamic(() => import("./effects/split-reveal"), { ssr: false }),
  "velocity-marquee": dynamic(() => import("./effects/velocity-marquee"), { ssr: false }),
  "image-distortion": dynamic(() => import("./effects/image-distortion"), { ssr: false }),
  "ink-cursor": dynamic(() => import("./effects/ink-cursor"), { ssr: false }),
  "liquid-gradient": dynamic(() => import("./effects/liquid-gradient"), { ssr: false }),
  "ascii-field": dynamic(() => import("./effects/ascii-field"), { ssr: false }),
  "grid-distortion": dynamic(() => import("./effects/grid-distortion"), { ssr: false }),
  "counter-loader": dynamic(() => import("./effects/counter-loader"), { ssr: false }),
  "curtain-transition": dynamic(() => import("./effects/curtain-transition"), { ssr: false }),
};

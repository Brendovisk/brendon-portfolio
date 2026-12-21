"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { MOTION_OK } from "@/lib/media";
import { imageRegistry } from "./image-registry";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
};

/**
 * A real <img> that the WebGL stage mirrors with a distortion shader. The
 * stage hides the <img> once its texture is ready; until then, and with
 * reduced motion, the plain image shows.
 */
export function DistortedImage({ src, alt, width, height, className }: Props) {
  const imgRef = useRef<HTMLImageElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const el = imgRef.current;
      if (!el || !contextSafe) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const entry = imageRegistry.register(el, src);

        const onMove = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          entry.pointer.x = (e.clientX - r.left) / r.width;
          entry.pointer.y = 1 - (e.clientY - r.top) / r.height;
        };
        const onEnter = contextSafe(() => gsap.to(entry.hover, { value: 1, duration: 0.6, ease: "power3.out" }));
        const onLeave = contextSafe(() => gsap.to(entry.hover, { value: 0, duration: 0.9, ease: "power3.out" }));

        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerenter", onEnter);
        el.addEventListener("pointerleave", onLeave);

        return () => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerenter", onEnter);
          el.removeEventListener("pointerleave", onLeave);
          imageRegistry.unregister(entry);
          el.style.opacity = "";
        };
      });

      return () => mm.revert();
    },
    { dependencies: [src], revertOnUpdate: true },
  );

  // eslint-disable-next-line @next/next/no-img-element -- the WebGL stage needs the exact source URL to build its texture
  return <img ref={imgRef} src={src} alt={alt} width={width} height={height} className={className} />;
}

"use client";

import { Canvas } from "@react-three/fiber";
import { FINE_POINTER, MOTION_OK } from "@/lib/media";
import { useMediaQuery } from "@/lib/use-media-query";
import { ImagePlanes } from "./image-planes";
import { InkTrail } from "./ink-trail";

/** One fixed canvas behind the page for every WebGL effect, so the site holds a single GL context. */
export function WebGLStage() {
  const motionOk = useMediaQuery(MOTION_OK);
  const finePointer = useMediaQuery(FINE_POINTER);

  if (!motionOk) return null;

  return (
    <Canvas
      data-testid="webgl-stage"
      aria-hidden
      orthographic
      flat
      // Effects ask for frames (invalidate) only while something moves, so an idle page draws nothing.
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 500], zoom: 1, near: 0.1, far: 1000 }}
      gl={{ alpha: true, antialias: false }}
      style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}
    >
      {finePointer && <InkTrail />}
      <ImagePlanes />
    </Canvas>
  );
}

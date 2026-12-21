"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Camera,
  Color,
  HalfFloatType,
  LinearSRGBColorSpace,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Texture,
} from "three";
import { fullscreenVertex, inkDisplayFragment, inkSimFragment } from "./shaders";

const SIM_SCALE = 0.35;
/** Ink fades by 4% a frame, so 2.5s after the pointer stops (0.96^150) nothing is left to draw. */
export const INK_LIFETIME_MS = 2500;

export function inkAlive(msSinceMove: number): boolean {
  return msSinceMove < INK_LIFETIME_MS;
}
const FALLBACK_ACCENT = "#e8412e";

type Simulation = {
  read: WebGLRenderTarget;
  write: WebGLRenderTarget;
  material: ShaderMaterial;
  scene: Scene;
  camera: Camera;
};

function createSimulation(): Simulation {
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const material = new ShaderMaterial({
    vertexShader: fullscreenVertex,
    fragmentShader: inkSimFragment,
    uniforms: {
      uPrev: { value: null },
      uTexel: { value: new Vector2() },
      uPointer: { value: new Vector2(-1, -1) },
      uPointerVelocity: { value: new Vector2() },
      uAspect: { value: 1 },
      uTime: { value: 0 },
      uDissipation: { value: 0.96 },
    },
  });
  const scene = new Scene();
  scene.add(new Mesh(new PlaneGeometry(1, 1), material));
  return { read: target(), write: target(), material, scene, camera: new Camera() };
}

const createDisplayUniforms = () => ({
  uInk: { value: null as Texture | null },
  uColor: { value: new Color() },
});

export function InkTrail() {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const lastMove = useRef(-Infinity);

  const sim = useRef<Simulation | null>(null);
  const display = useRef<ShaderMaterial>(null);
  const [displayUniforms] = useState(createDisplayUniforms);
  const pointer = useRef({ current: new Vector2(-1, -1), last: new Vector2(-1, -1), velocity: new Vector2() });

  useEffect(() => {
    const simulation = createSimulation();
    sim.current = simulation;

    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    // Shaders here output raw sRGB, so skip three's sRGB → linear conversion.
    display.current?.uniforms.uColor.value.setStyle(accent || FALLBACK_ACCENT, LinearSRGBColorSpace);

    const onMove = (e: PointerEvent) => {
      pointer.current.current.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
      lastMove.current = performance.now();
      invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onMove);
      simulation.read.dispose();
      simulation.write.dispose();
      simulation.material.dispose();
      sim.current = null;
    };
  }, [invalidate]);

  useEffect(() => {
    const simulation = sim.current;
    if (!simulation) return;
    const w = Math.max(1, Math.round(size.width * SIM_SCALE));
    const h = Math.max(1, Math.round(size.height * SIM_SCALE));
    simulation.read.setSize(w, h);
    simulation.write.setSize(w, h);
    simulation.material.uniforms.uTexel.value.set(1 / w, 1 / h);
    simulation.material.uniforms.uAspect.value = size.width / size.height;
  }, [size]);

  useFrame(({ clock }, delta) => {
    const simulation = sim.current;
    const mat = display.current;
    if (!simulation || !mat) return;

    const p = pointer.current;
    if (p.last.x < 0) p.velocity.set(0, 0);
    else p.velocity.subVectors(p.current, p.last);
    p.last.copy(p.current);

    const u = simulation.material.uniforms;
    u.uPrev.value = simulation.read.texture;
    u.uPointer.value.copy(p.current);
    u.uPointerVelocity.value.copy(p.velocity);
    u.uTime.value = clock.elapsedTime;
    u.uDissipation.value = Math.pow(0.96, delta * 60);

    gl.setRenderTarget(simulation.write);
    gl.render(simulation.scene, simulation.camera);
    gl.setRenderTarget(null);
    [simulation.read, simulation.write] = [simulation.write, simulation.read];

    mat.uniforms.uInk.value = simulation.read.texture;
    if (inkAlive(performance.now() - lastMove.current)) invalidate();
  });

  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={display}
        vertexShader={fullscreenVertex}
        fragmentShader={inkDisplayFragment}
        uniforms={displayUniforms}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}

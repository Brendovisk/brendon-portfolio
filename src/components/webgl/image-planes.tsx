"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Mesh, NoColorSpace, ShaderMaterial, TextureLoader, Vector2, type Texture } from "three";
import { scrollState } from "@/lib/scroll-state";
import { coverScale, isInViewport, rectToPlane } from "./geometry";
import { imageRegistry, type TrackedImage } from "./image-registry";
import { imageFragment, imageVertex } from "./shaders";

const MAX_BEND = 0.12;
const BEND_PER_VELOCITY = 0.004;

const createUniforms = () => ({
  uTexture: { value: null as Texture | null },
  uCover: { value: new Vector2(1, 1) },
  uPointer: { value: new Vector2(0.5, 0.5) },
  uHover: { value: 0 },
  uBend: { value: 0 },
  uTime: { value: 0 },
});

function ImagePlane({ image, bend }: { image: TrackedImage; bend: RefObject<number> }) {
  const mesh = useRef<Mesh>(null);
  const material = useRef<ShaderMaterial>(null);
  const texture = useRef<Texture | null>(null);
  const [uniforms] = useState(createUniforms);

  useEffect(() => {
    let cancelled = false;
    let loaded: Texture | null = null;
    new TextureLoader().loadAsync(image.src).then((tex) => {
      if (cancelled) return tex.dispose();
      tex.colorSpace = NoColorSpace;
      loaded = tex;
      texture.current = tex;
      if (material.current) material.current.uniforms.uTexture.value = tex;
      image.el.style.opacity = "0";
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
      texture.current = null;
      image.el.style.opacity = "";
    };
  }, [image]);

  useFrame(({ size, clock }) => {
    const m = mesh.current;
    const mat = material.current;
    const tex = texture.current;
    if (!m || !mat) return;

    const rect = image.el.getBoundingClientRect();
    m.visible = tex !== null && isInViewport(rect, size, 100);
    if (!m.visible || !tex) return;

    const plane = rectToPlane(rect, size);
    m.position.set(plane.x, plane.y, 0);
    m.scale.set(plane.width, plane.height, 1);

    const { width, height } = tex.image as HTMLImageElement;
    const u = mat.uniforms;
    u.uCover.value.set(...coverScale(plane.width, plane.height, width, height));
    u.uPointer.value.set(image.pointer.x, image.pointer.y);
    u.uHover.value = image.hover.value;
    u.uBend.value = bend.current;
    u.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh ref={mesh} visible={false}>
      <planeGeometry args={[1, 1, 32, 32]} />
      <shaderMaterial ref={material} vertexShader={imageVertex} fragmentShader={imageFragment} uniforms={uniforms} />
    </mesh>
  );
}

export function ImagePlanes() {
  const bend = useRef(0);
  const images = useSyncExternalStore(
    imageRegistry.subscribe,
    imageRegistry.getSnapshot,
    imageRegistry.getServerSnapshot,
  );

  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (images.length) invalidate();
  }, [images, invalidate]);

  useFrame(() => {
    // Planes follow their images through scroll and hover, so they draw every frame while any exist.
    if (images.length) invalidate();
    const target = Math.max(-MAX_BEND, Math.min(MAX_BEND, -scrollState.velocity * BEND_PER_VELOCITY));
    bend.current += (target - bend.current) * 0.1;
  });

  return images.map((image) => <ImagePlane key={image.id} image={image} bend={bend} />);
}

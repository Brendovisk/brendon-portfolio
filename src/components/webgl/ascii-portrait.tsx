"use client";

import Image, { type StaticImageData } from "next/image";
import { type ReactNode, useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { MOTION_OK, REDUCED_MOTION } from "@/lib/media";
import { cellLevels, cellSize, GLYPHS, placePortrait, pushRadius, stepField } from "./ascii";

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uLevels;
uniform sampler2D uAtlas;
uniform sampler2D uField;
uniform float uGlyphs;
uniform float uCell;
uniform float uProgress;
uniform float uTime;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  vec2 inCell = fract(gl_FragCoord.xy / uCell);
  // The cursor pushes the figure aside: each cell shows the cell its offset sends it to.
  vec2 off = texelFetch(uField, ivec2(cell), 0).rg;
  float heat = clamp(length(off) / (uCell * 2.5), 0.0, 1.0);
  ivec2 from = ivec2(cell - floor(off / uCell + 0.5));
  if (any(lessThan(from, ivec2(0))) || any(greaterThanEqual(from, textureSize(uLevels, 0)))) discard;
  vec2 levels = texelFetch(uLevels, from, 0).rg;
  if (levels.g < 0.5) discard;
  float v = pow(levels.r, 0.85);
  float target = max(1.0, floor(v * (uGlyphs - 0.001)));

  float r = hash(cell);
  if (uProgress < r * 0.6) discard;
  bool settled = uProgress >= 0.4 + r * 0.6;
  float noise = 1.0 + floor(hash(cell + floor(uTime * 14.0)) * (uGlyphs - 1.0));
  bool stirred = hash(cell * 1.7 + floor(uTime * 10.0)) < heat * 0.5;
  float index = settled && !stirred ? target : noise;

  float ink = texture(uAtlas, vec2((index + inCell.x) / uGlyphs, inCell.y)).r;
  vec3 lead = vec3(0.545, 0.529, 0.498);
  vec3 paper = vec3(0.925, 0.922, 0.906);
  vec3 stock = vec3(0.91, 0.255, 0.18);
  vec3 col = settled ? mix(lead, paper, smoothstep(0.05, 0.45, v)) : lead;
  col = mix(col, stock, smoothstep(0.15, 0.8, heat));
  outColor = vec4(col * ink, ink);
}`;

function compile(gl: WebGL2RenderingContext) {
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "Shader error");
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Link error");
  return program;
}

function glyphAtlas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size * GLYPHS.length;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${size * 0.86}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  Array.from(GLYPHS).forEach((glyph, i) => ctx.fillText(glyph, i * size + size / 2, size / 2 + size * 0.04));
  return canvas;
}

function texture(gl: WebGL2RenderingContext, unit: number, source: TexImageSource) {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

type Props = {
  src: StaticImageData;
  alt: string;
  sizes: string;
  className?: string;
  /** Classes for the fallback `<img>`, e.g. to fit it to a box the figure is stretched to. */
  imageClassName?: string;
  /** Classes for the canvas, e.g. to draw past the figure's sides. */
  canvasClassName?: string;
  children?: ReactNode;
};

/**
 * A photo set in type: a shader draws it as glyphs picked by brightness, settling out of noise as it
 * scrolls in, and parting around the cursor, easing back when it leaves. The photo stays in the page as an
 * `<img>`, hidden once the type is drawn and shown as is when WebGL is unavailable. If the figure is sized to
 * a box of another shape, the photo fits its height, anchored to the top and centred across; a
 * `--portrait-zoom` custom property on the figure enlarges it from the top, and `--portrait-crop` cuts that
 * fraction of its height off the top.
 */
export function AsciiPortrait({ src, alt, sizes, className, imageClassName, canvasClassName, children }: Props) {
  const rootRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const img = imgRef.current;
      const canvas = canvasRef.current;
      const gl = canvas?.getContext("webgl2", { premultipliedAlpha: true });
      if (!root || !img || !canvas || !gl) return;

      let disposed = false;
      let frame = 0;
      let last = 0;
      const state = { progress: 0, strength: 0, hovering: false };
      const pointer = { x: 0, y: 0, px: 0, py: 0 };
      let field = new Float32Array(2);
      let cols = 1;
      let rows = 1;
      let fieldMax = 0;
      let draw = () => {};

      const frameNow = (now: number) => {
        frame = 0;
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
        last = now;
        if (state.strength > 0 || fieldMax > 0) {
          fieldMax = stepField(
            field,
            cols,
            cellSize(root.clientWidth) * dpr,
            {
              x: pointer.x,
              y: pointer.y,
              dx: pointer.x - pointer.px,
              dy: pointer.y - pointer.py,
              strength: state.strength,
              radius: pushRadius(root.clientWidth) * dpr,
            },
            dt,
          );
          pointer.px = pointer.x;
          pointer.py = pointer.y;
          if (fieldMax < 0.05 && state.strength === 0) {
            field.fill(0);
            fieldMax = 0;
          }
          uploadField();
        }
        draw();
        if (state.hovering || state.strength > 0 || fieldMax > 0) requestDraw();
        else last = 0;
      };
      const requestDraw = () => {
        if (!frame) frame = requestAnimationFrame(frameNow);
      };

      const program = compile(gl);
      gl.useProgram(program);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const u = (name: string) => gl.getUniformLocation(program, name);
      const atlas = texture(gl, 1, glyphAtlas(64));
      gl.uniform1i(u("uLevels"), 0);
      gl.uniform1i(u("uAtlas"), 1);
      gl.uniform1i(u("uField"), 2);
      gl.uniform1f(u("uGlyphs"), GLYPHS.length);
      let decoded = false;

      const grid = (unit: number) => {
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        return tex;
      };
      const levelsTexture = grid(0);
      const fieldTexture = grid(2);
      const upload = (unit: number, tex: WebGLTexture | null, upload: () => void) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        // Flip-Y is global state and the atlas upload turned it on; these grids are laid out bottom-up already.
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        upload();
      };
      const uploadField = () =>
        upload(2, fieldTexture, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, cols, rows, 0, gl.RG, gl.FLOAT, field));
      const uploadLevels = () => {
        if (!decoded) return;
        const cell = cellSize(root.clientWidth) * dpr;
        const sample = document.createElement("canvas");
        sample.width = cols;
        sample.height = rows;
        const ctx = sample.getContext("2d", { willReadFrequently: true })!;
        ctx.imageSmoothingQuality = "high";
        const style = getComputedStyle(root);
        const zoom = parseFloat(style.getPropertyValue("--portrait-zoom")) || 1;
        const crop = parseFloat(style.getPropertyValue("--portrait-crop")) || 0;
        const { x, y, w, h } = placePortrait(
          img.naturalWidth,
          img.naturalHeight,
          canvas.width,
          canvas.height,
          zoom,
          crop,
        );
        ctx.drawImage(img, x / cell, y / cell, w / cell, h / cell);
        const topDown = cellLevels(ctx.getImageData(0, 0, cols, rows).data, cols, rows);
        const bottomUp = new Uint8Array(topDown.length);
        for (let y = 0; y < rows; y++) {
          bottomUp.set(topDown.subarray(y * cols * 2, (y + 1) * cols * 2), (rows - 1 - y) * cols * 2);
        }
        upload(0, levelsTexture, () =>
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, cols, rows, 0, gl.RG, gl.UNSIGNED_BYTE, bottomUp),
        );
      };

      let dpr = 1;
      const resize = () => {
        dpr = Math.min(window.devicePixelRatio, 1.5);
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
        const cell = cellSize(root.clientWidth) * dpr;
        cols = Math.ceil(canvas.width / cell);
        rows = Math.ceil(canvas.height / cell);
        field = new Float32Array(cols * rows * 2);
        fieldMax = 0;
        uploadField();
        uploadLevels();
        requestDraw();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      resize();

      draw = () => {
        if (!decoded) return;
        gl.uniform1f(u("uCell"), cellSize(root.clientWidth) * dpr);
        gl.uniform1f(u("uProgress"), state.progress);
        gl.uniform1f(u("uTime"), performance.now() / 1000);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      const mm = gsap.matchMedia();
      const loading = new AbortController();
      // Firefox rejects decode() on a lazy image that hasn't started loading, instead of waiting for it.
      const loaded = new Promise<void>((resolve) => {
        if (img.complete) return resolve();
        img.addEventListener("load", () => resolve(), { once: true, signal: loading.signal });
        img.addEventListener("error", () => resolve(), { once: true, signal: loading.signal });
      });
      loaded
        .then(() => img.decode())
        .catch(() => undefined)
        .then(() => {
          if (disposed || !img.naturalWidth) return;
          decoded = true;
          uploadLevels();
          root.dataset.ready = "";

          mm.add(REDUCED_MOTION, () => {
            state.progress = 1;
            requestDraw();
          });

          mm.add(MOTION_OK, () => {
            const reveal = gsap.to(state, {
              progress: 1,
              duration: 1.8,
              ease: "power2.inOut",
              paused: true,
              onComplete: () => gsap.ticker.remove(requestDraw),
            });
            const trigger = ScrollTrigger.create({
              trigger: root,
              start: "top 75%",
              once: true,
              onEnter: () => {
                // Scrambling glyphs need a fresh frame every tick until the last cell settles.
                gsap.ticker.add(requestDraw);
                reveal.play();
              },
            });
            return () => {
              gsap.ticker.remove(requestDraw);
              trigger.kill();
            };
          });

          mm.add(MOTION_OK, () => {
            const place = (e: PointerEvent) => {
              const box = canvas.getBoundingClientRect();
              pointer.x = (e.clientX - box.left) * dpr;
              pointer.y = canvas.height - (e.clientY - box.top) * dpr;
            };
            const press = (e: PointerEvent) => {
              place(e);
              pointer.px = pointer.x;
              pointer.py = pointer.y;
              state.hovering = true;
              gsap.to(state, { strength: 1, duration: 0.6, ease: "power2.out", overwrite: "auto" });
              requestDraw();
            };
            const release = () => {
              if (!state.hovering) return;
              state.hovering = false;
              gsap.to(state, { strength: 0, duration: 1.4, ease: "power2.inOut", overwrite: "auto" });
              requestDraw();
            };
            // A mouse pushes while it hovers; a finger or pen while it's down. A vertical swipe still
            // scrolls the page (touch-action: pan-y) and cancels the press, which eases the type back.
            const onEnter = (e: PointerEvent) => {
              if (e.pointerType === "mouse") press(e);
            };
            const onDown = (e: PointerEvent) => {
              if (e.pointerType !== "mouse") press(e);
            };
            const onMove = (e: PointerEvent) => {
              if (!state.hovering) return;
              place(e);
              requestDraw();
            };
            const onLeave = (e: PointerEvent) => {
              if (e.pointerType === "mouse") release();
            };
            const onUp = (e: PointerEvent) => {
              if (e.pointerType !== "mouse") release();
            };
            const events = [
              ["pointerenter", onEnter],
              ["pointerdown", onDown],
              ["pointermove", onMove],
              ["pointerleave", onLeave],
              ["pointerup", onUp],
              ["pointercancel", onUp],
            ] as const;
            for (const [type, handler] of events) root.addEventListener(type, handler);
            return () => {
              for (const [type, handler] of events) root.removeEventListener(type, handler);
              gsap.killTweensOf(state);
              state.hovering = false;
              state.strength = 0;
            };
          });
        });

      return () => {
        disposed = true;
        loading.abort();
        mm.revert();
        cancelAnimationFrame(frame);
        ro.disconnect();
        delete root.dataset.ready;
        gl.deleteTexture(atlas);
        gl.deleteTexture(fieldTexture);
        gl.deleteTexture(levelsTexture);
        gl.deleteBuffer(buffer);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(program);
      };
    },
    { scope: rootRef },
  );

  return (
    <figure ref={rootRef} className={cn("group relative m-0 touch-pan-y", className)}>
      <Image
        ref={imgRef}
        src={src}
        alt={alt}
        sizes={sizes}
        className={cn("h-auto w-full group-data-ready:opacity-0", imageClassName)}
      />
      <canvas ref={canvasRef} aria-hidden className={cn("absolute inset-0 h-full w-full", canvasClassName)} />
      {children}
    </figure>
  );
}

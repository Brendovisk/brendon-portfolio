"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Image URL (same origin or CORS-enabled). Defaults to a generated poster. */
  src?: string;
  label?: string;
  background?: string;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uCover;
uniform vec2 uPointer;
uniform float uHover;
uniform float uTime;
in vec2 vUv;
out vec4 outColor;

void main() {
  vec2 uv = (vUv - 0.5) * uCover + 0.5;
  vec2 toPointer = vUv - uPointer;
  float dist = length(toPointer);
  float ripple = sin(dist * 32.0 - uTime * 6.0) * exp(-dist * 5.0) * 0.025 * uHover;
  uv += normalize(toPointer + 1e-5) * ripple;
  uv = (uv - 0.5) * (1.0 - 0.06 * uHover) + 0.5;
  float shift = uHover * 0.006 + abs(ripple) * 0.5;
  outColor = vec4(
    texture(uTex, uv + vec2(shift, 0.0)).r,
    texture(uTex, uv).g,
    texture(uTex, uv - vec2(shift, 0.0)).b,
    1.0
  );
}`;

function createProgram(gl: WebGL2RenderingContext, fragment: string) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? "Shader error");
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Link error");
  return program;
}

function poster(label: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 900;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#141210";
  ctx.fillRect(0, 0, 1200, 900);
  ctx.strokeStyle = "#3a3631";
  ctx.lineWidth = 3;
  for (let x = 60; x < 1200; x += 120) ctx.strokeRect(x, 60, 0.01, 780);
  ctx.fillStyle = "#e8412e";
  ctx.font = "800 330px Helvetica, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 600, 470);
  return canvas;
}

/** An image drawn by a fragment shader: it ripples around the pointer and splits its colour channels. */
export default function ImageDistortion({ src, label = "PROOF", background = "#141210" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", { antialias: true });
    if (!canvas || !gl) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const program = createProgram(gl, FRAG);
    gl.useProgram(program);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const texture = gl.createTexture();
    let imageAspect = 4 / 3;
    const upload = (source: TexImageSource, aspect: number) => {
      imageAspect = aspect;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    };
    upload(poster(label), 4 / 3);
    if (src) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => upload(img, img.naturalWidth / img.naturalHeight);
      img.src = src;
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, target: 0 };
    let lastMove = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width;
      pointer.ty = 1 - (e.clientY - r.top) / r.height;
      pointer.target = 1;
      lastMove = performance.now();
    };
    const onLeave = () => (pointer.target = 0);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    const draw = (time: number) => {
      const canvasAspect = canvas.width / canvas.height;
      const ratio = canvasAspect / imageAspect;
      gl.uniform2f(u("uCover"), ratio > 1 ? 1 : ratio, ratio > 1 ? 1 / ratio : 1);
      gl.uniform2f(u("uPointer"), pointer.x, pointer.y);
      gl.uniform1f(u("uHover"), pointer.hover);
      gl.uniform1f(u("uTime"), time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = 0;
    let running = false;
    const loop = (now: number) => {
      const t = now / 1000;
      // With no pointer around, a ghost pointer circles so the ripple shows at a glance.
      if (now - lastMove > 2000) {
        pointer.tx = 0.5 + Math.cos(t * 0.9) * 0.25;
        pointer.ty = 0.5 + Math.sin(t * 1.3) * 0.2;
        pointer.target = 0.7;
      }
      pointer.x += (pointer.tx - pointer.x) * 0.1;
      pointer.y += (pointer.ty - pointer.y) * 0.1;
      pointer.hover += (pointer.target - pointer.hover) * 0.06;
      draw(t);
      frame = requestAnimationFrame(loop);
    };
    // Only animate while on screen.
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        frame = requestAnimationFrame(loop);
      } else if (!entry.isIntersecting) {
        running = false;
        cancelAnimationFrame(frame);
      }
    });

    if (still) {
      frame = requestAnimationFrame(() => draw(0));
    } else {
      io.observe(canvas);
    }

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [src, label]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={src ? "Distorted image" : `Poster reading ${label}`}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}

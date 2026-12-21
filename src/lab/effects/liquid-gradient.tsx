"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Four colours from darkest to brightest, as [r, g, b] in 0–1. */
  palette?: [number, number, number][];
  /** Animation speed multiplier. */
  speed?: number;
};

const PALETTE: [number, number, number][] = [
  [0.078, 0.071, 0.063],
  [0.227, 0.212, 0.192],
  [0.91, 0.255, 0.18],
  [0.925, 0.922, 0.906],
];

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform vec3 uColors[4];
in vec2 vUv;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = vUv * vec2(uResolution.x / uResolution.y, 1.0) * 2.2;
  vec2 m = uPointer * vec2(uResolution.x / uResolution.y, 1.0) * 2.2;
  float t = uTime * 0.12;

  // Domain warping: noise displaces the coordinates that feed more noise.
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  float pull = exp(-dot(p - m, p - m) * 1.5);
  vec2 r = vec2(fbm(p + 4.0 * q + vec2(1.7, 9.2) + pull), fbm(p + 4.0 * q + vec2(8.3, 2.8) - pull));
  float f = fbm(p + 4.0 * r);

  vec3 col = mix(uColors[0], uColors[1], smoothstep(0.15, 0.5, f));
  col = mix(col, uColors[2], smoothstep(0.4, 0.72, f * length(q) * 1.4));
  col = mix(col, uColors[3], smoothstep(0.8, 1.0, f + 0.3 * r.x) * 0.5);

  // Film grain hides banding in the dark ramps.
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.03;
  outColor = vec4(col, 1.0);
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

/** A slow liquid of warped noise mapped onto a four-colour ramp; the pointer pulls the flow. */
export default function LiquidGradient({ palette = PALETTE, speed = 1 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = palette.flat().join();

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2");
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
    gl.uniform3fv(u("uColors"), colors.split(",").map(Number));

    const resize = () => {
      // Noise is soft, so render at most at 1x density.
      const dpr = Math.min(window.devicePixelRatio, 1);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width;
      pointer.ty = 1 - (e.clientY - r.top) / r.height;
    };
    canvas.addEventListener("pointermove", onMove);

    const draw = (time: number) => {
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      gl.uniform2f(u("uResolution"), canvas.width, canvas.height);
      gl.uniform2f(u("uPointer"), pointer.x, pointer.y);
      gl.uniform1f(u("uTime"), time * speed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = 0;
    let running = false;
    const loop = (now: number) => {
      draw(now / 1000);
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
    if (still) frame = requestAnimationFrame(() => draw(12));
    else io.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [colors, speed]);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        background: "radial-gradient(circle at 30% 60%, #e8412e, #3a3631 45%, #141210 80%)",
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}

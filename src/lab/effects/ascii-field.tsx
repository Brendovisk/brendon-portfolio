"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Glyphs from emptiest to densest. */
  glyphs?: string;
  /** Cell size in CSS px. */
  cell?: number;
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
uniform sampler2D uAtlas;
uniform float uGlyphs;
uniform float uCell;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
out vec4 outColor;

float blob(vec2 p, vec2 c, float r) { return r * r / (dot(p - c, p - c) + 1e-4); }

void main() {
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  vec2 inCell = fract(gl_FragCoord.xy / uCell);
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec2 p = (cell * uCell + uCell * 0.5) / uResolution * aspect;
  float t = uTime;

  // A metaball field: three drifting blobs plus one held by the pointer.
  float field = blob(p, vec2(0.5 + 0.35 * sin(t * 0.7), 0.5 + 0.25 * cos(t * 0.9)) * aspect, 0.16)
    + blob(p, vec2(0.5 + 0.3 * cos(t * 0.5 + 2.0), 0.5 + 0.3 * sin(t * 0.6)) * aspect, 0.12)
    + blob(p, vec2(0.5 + 0.4 * sin(t * 0.3 + 4.0), 0.5 + 0.2 * sin(t * 1.1)) * aspect, 0.1)
    + blob(p, uPointer * aspect, 0.13);
  float wave = 0.08 * sin(p.x * 18.0 + t * 2.0) * sin(p.y * 14.0 - t * 1.5);
  float lum = clamp(field * 0.35 + wave, 0.0, 0.999);

  float index = floor(lum * uGlyphs);
  float ink = texture(uAtlas, vec2((index + inCell.x) / uGlyphs, inCell.y)).r;
  vec3 lead = vec3(0.545, 0.529, 0.498);
  vec3 paper = vec3(0.925, 0.922, 0.906);
  vec3 stock = vec3(0.91, 0.255, 0.18);
  vec3 col = mix(lead, paper, smoothstep(0.3, 0.7, lum));
  col = mix(col, stock, smoothstep(0.85, 0.99, lum));
  outColor = vec4(col * ink, ink);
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

/** All glyphs side by side in one strip; the shader picks a column by brightness. */
function atlas(glyphs: string, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size * glyphs.length;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${size * 0.86}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  Array.from(glyphs).forEach((glyph, i) => ctx.fillText(glyph, i * size + size / 2, size / 2 + size * 0.04));
  return canvas;
}

/** A moving metaball field drawn as ASCII: brightness picks the glyph, glyphs come from a font atlas. */
export default function AsciiField({ glyphs = " .:-=+*#%@", cell = 12, background = "#141210" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", { premultipliedAlpha: true });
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
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(glyphs, 64));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.uniform1i(u("uAtlas"), 0);
    gl.uniform1f(u("uGlyphs"), glyphs.length);

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let lastMove = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width;
      pointer.ty = 1 - (e.clientY - r.top) / r.height;
      lastMove = performance.now();
    };
    canvas.addEventListener("pointermove", onMove);

    const draw = (time: number) => {
      // With no pointer around, the pointer blob wanders so the field keeps changing.
      if (performance.now() - lastMove > 2000) {
        pointer.tx = 0.5 + Math.cos(time * 0.8) * 0.3;
        pointer.ty = 0.5 + Math.sin(time * 1.2) * 0.25;
      }
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      gl.uniform1f(u("uCell"), cell * dpr);
      gl.uniform2f(u("uResolution"), canvas.width, canvas.height);
      gl.uniform2f(u("uPointer"), pointer.x, pointer.y);
      gl.uniform1f(u("uTime"), time);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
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
    if (still) frame = requestAnimationFrame(() => draw(3));
    else io.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [glyphs, cell]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background }}>
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}

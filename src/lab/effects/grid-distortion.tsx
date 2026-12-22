"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Image URL (same origin or CORS-enabled). Defaults to a generated poster. */
  src?: string;
  label?: string;
  /** Cells per side of the displacement grid. */
  grid?: number;
  /** Radius of influence, in share of the frame width. */
  radius?: number;
  /** How fast the grid settles back; closer to 1 is slower. */
  relaxation?: number;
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
uniform sampler2D uImage;
uniform sampler2D uGrid;
uniform vec2 uCover;
in vec2 vUv;
out vec4 outColor;

void main() {
  vec2 offset = (texture(uGrid, vUv).rg - 0.5) * 2.0;
  vec2 uv = (vUv - 0.5) * uCover + 0.5 - offset * 0.12;
  float split = length(offset) * 0.01;
  outColor = vec4(
    texture(uImage, uv + vec2(split, 0.0)).r,
    texture(uImage, uv).g,
    texture(uImage, uv - vec2(split, 0.0)).b,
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
  ctx.fillStyle = "#e8412e";
  ctx.fillRect(80, 80, 1040, 740);
  ctx.fillStyle = "#141210";
  ctx.font = "800 300px Helvetica, Arial, sans-serif";
  // Short labels grow to fill the sheet; long ones shrink to fit it.
  const size = Math.min(560, (300 * 880) / ctx.measureText(label).width);
  ctx.font = `800 ${size}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 600, 470);
  return canvas;
}

/** An image displaced by a coarse grid; pointer speed pushes the cells and they relax back. */
export default function GridDistortion({
  src,
  label = "GRID",
  grid = 18,
  radius = 0.18,
  relaxation = 0.9,
  background = "#141210",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    const image = gl.createTexture();
    let imageAspect = 4 / 3;
    const upload = (source: TexImageSource, aspect: number) => {
      imageAspect = aspect;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, image);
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

    // Offsets live on the CPU as floats and go up as bytes, 0.5 meaning no shift.
    const offsets = new Float32Array(grid * grid * 2);
    const bytes = new Uint8Array(grid * grid * 4);
    const gridTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gridTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, grid, grid, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    // Nearest filtering keeps the blocky, gridded look.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.uniform1i(u("uImage"), 0);
    gl.uniform1i(u("uGrid"), 1);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const pointer = { x: -1, y: -1, vx: 0, vy: 0 };
    let lastMove = 0;
    const setPointer = (x: number, y: number) => {
      if (pointer.x >= 0) {
        pointer.vx = x - pointer.x;
        pointer.vy = y - pointer.y;
      }
      pointer.x = x;
      pointer.y = y;
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      setPointer((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
      lastMove = performance.now();
    };
    canvas.addEventListener("pointermove", onMove);

    const step = (time: number) => {
      // With no pointer around, a ghost pointer sweeps so the grid moves at a glance.
      if (performance.now() - lastMove > 2000) {
        setPointer(0.5 + Math.sin(time * 1.3) * 0.38, 0.5 + Math.sin(time * 0.9) * 0.3);
      }
      const aspect = canvas.width / canvas.height;
      for (let j = 0; j < grid; j++) {
        for (let i = 0; i < grid; i++) {
          const k = (j * grid + i) * 2;
          const dx = ((i + 0.5) / grid - pointer.x) * aspect;
          const dy = (j + 0.5) / grid - pointer.y;
          const falloff = Math.max(0, 1 - Math.hypot(dx, dy) / radius);
          offsets[k] = Math.max(-1, Math.min(1, offsets[k] * relaxation + pointer.vx * falloff * 6));
          offsets[k + 1] = Math.max(-1, Math.min(1, offsets[k + 1] * relaxation + pointer.vy * falloff * 6));
          bytes[k * 2] = (offsets[k] * 0.5 + 0.5) * 255;
          bytes[k * 2 + 1] = (offsets[k + 1] * 0.5 + 0.5) * 255;
        }
      }
      pointer.vx *= 0.5;
      pointer.vy *= 0.5;
      gl.activeTexture(gl.TEXTURE1);
      // Flip-Y is global state; a late image upload may have turned it on.
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid, grid, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    };

    const draw = () => {
      const ratio = canvas.width / canvas.height / imageAspect;
      gl.uniform2f(u("uCover"), ratio > 1 ? 1 : ratio, ratio > 1 ? 1 / ratio : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = 0;
    let running = false;
    const loop = (now: number) => {
      step(now / 1000);
      draw();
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
      for (let k = 0; k < bytes.length; k += 4) {
        bytes[k] = 128;
        bytes[k + 1] = 128;
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid, grid, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      frame = requestAnimationFrame(draw);
    } else {
      io.observe(canvas);
    }

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      gl.deleteTexture(image);
      gl.deleteTexture(gridTexture);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [src, label, grid, radius, relaxation]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={src ? "Image on a distortion grid" : `Poster reading ${label}`}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}

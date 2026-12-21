"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Ink colour as [r, g, b] in 0–1. */
  ink?: [number, number, number];
  /** Share of ink kept per frame at 60fps; lower fades faster. */
  persistence?: number;
  background?: string;
  text?: string;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const SIM = `#version 300 es
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec2 uPointer;
uniform vec2 uVelocity;
uniform float uAspect;
uniform float uTime;
uniform float uKeep;
in vec2 vUv;
out vec4 outColor;

void main() {
  // A slow curl-like flow drags old ink sideways so it drifts as it fades.
  vec2 flow = vec2(sin(vUv.y * 7.0 + uTime * 0.7), cos(vUv.x * 7.0 - uTime * 0.6)) * 0.0012;
  vec2 p = vUv - flow;
  float blurred = (
    texture(uPrev, p).r * 4.0 +
    texture(uPrev, p + vec2(uTexel.x, 0.0)).r +
    texture(uPrev, p - vec2(uTexel.x, 0.0)).r +
    texture(uPrev, p + vec2(0.0, uTexel.y)).r +
    texture(uPrev, p - vec2(0.0, uTexel.y)).r
  ) / 8.0;
  vec2 d = (vUv - uPointer) * vec2(uAspect, 1.0);
  float strength = clamp(length(uVelocity) * 60.0, 0.0, 1.0);
  float splat = exp(-dot(d, d) / 0.0018) * strength;
  outColor = vec4(min(blurred * uKeep + splat, 1.0), 0.0, 0.0, 1.0);
}`;

const DISPLAY = `#version 300 es
precision highp float;
uniform sampler2D uInk;
uniform vec3 uColor;
in vec2 vUv;
out vec4 outColor;

void main() {
  float a = smoothstep(0.02, 0.8, texture(uInk, vUv).r) * 0.9;
  outColor = vec4(uColor * a, a);
}`;

const SIM_SCALE = 0.35;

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

/** Ink that bleeds from the pointer: a ping-pong simulation spreads, drifts and fades it each frame. */
export default function InkCursor({
  ink = [0.91, 0.255, 0.18],
  persistence = 0.96,
  background = "#141210",
  text = "Ink",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [r, g, b] = ink;

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", { premultipliedAlpha: true, alpha: true });
    if (!canvas || !gl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Half-float targets keep the fade smooth; plain bytes are the fallback when they can't be rendered to.
    const halfFloat = Boolean(gl.getExtension("EXT_color_buffer_float"));
    const sim = createProgram(gl, SIM);
    const display = createProgram(gl, DISPLAY);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const targets = [0, 1].map(() => ({ texture: gl.createTexture()!, fbo: gl.createFramebuffer()! }));
    let simW = 1;
    let simH = 1;
    const allocate = () => {
      for (const t of targets) {
        gl.bindTexture(gl.TEXTURE_2D, t.texture);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          halfFloat ? gl.RGBA16F : gl.RGBA8,
          simW,
          simH,
          0,
          gl.RGBA,
          halfFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
          null,
        );
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      simW = Math.max(1, Math.round(canvas.clientWidth * SIM_SCALE));
      simH = Math.max(1, Math.round(canvas.clientHeight * SIM_SCALE));
      allocate();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const pointer = { x: -1, y: -1, lastX: -1, lastY: -1 };
    let lastMove = 0;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = 1 - (e.clientY - rect.top) / rect.height;
      lastMove = performance.now();
    };
    canvas.addEventListener("pointermove", onMove);

    const su = (name: string) => gl.getUniformLocation(sim, name);
    const du = (name: string) => gl.getUniformLocation(display, name);

    let read = 0;
    let frame = 0;
    let running = false;
    let last = performance.now();
    const loop = (now: number) => {
      const t = now / 1000;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // With no pointer around, a ghost pointer draws loops so the ink shows at a glance.
      if (now - lastMove > 2000) {
        pointer.x = 0.5 + Math.sin(t * 1.1) * 0.32;
        pointer.y = 0.5 + Math.sin(t * 2.2) * 0.22;
      }
      const vx = pointer.lastX < 0 ? 0 : pointer.x - pointer.lastX;
      const vy = pointer.lastY < 0 ? 0 : pointer.y - pointer.lastY;
      pointer.lastX = pointer.x;
      pointer.lastY = pointer.y;

      const write = 1 - read;
      gl.useProgram(sim);
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[write].fbo);
      gl.viewport(0, 0, simW, simH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].texture);
      gl.uniform1i(su("uPrev"), 0);
      gl.uniform2f(su("uTexel"), 1 / simW, 1 / simH);
      gl.uniform2f(su("uPointer"), pointer.x, pointer.y);
      gl.uniform2f(su("uVelocity"), vx, vy);
      gl.uniform1f(su("uAspect"), canvas.width / canvas.height);
      gl.uniform1f(su("uTime"), t);
      gl.uniform1f(su("uKeep"), Math.pow(persistence, dt * 60));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      read = write;

      gl.useProgram(display);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].texture);
      gl.uniform1i(du("uInk"), 0);
      gl.uniform3f(du("uColor"), r, g, b);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      frame = requestAnimationFrame(loop);
    };
    // Only simulate while on screen.
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(loop);
      } else if (!entry.isIntersecting) {
        running = false;
        cancelAnimationFrame(frame);
      }
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      for (const t of targets) {
        gl.deleteTexture(t.texture);
        gl.deleteFramebuffer(t.fbo);
      }
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(sim);
      gl.deleteProgram(display);
    };
  }, [r, g, b, persistence]);

  return (
    <div
      style={{
        position: "relative",
        display: "grid",
        placeItems: "center",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        background,
        containerType: "inline-size",
      }}
    >
      <p
        aria-hidden
        style={{
          margin: 0,
          fontWeight: 800,
          fontSize: "30cqw",
          lineHeight: 1,
          textTransform: "uppercase",
          color: "#3a3631",
        }}
      >
        {text}
      </p>
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}

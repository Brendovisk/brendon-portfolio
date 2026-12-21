export const fullscreenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;

export const imageVertex = /* glsl */ `
  uniform float uBend;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.y += sin(uv.x * 3.14159265) * uBend;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const imageFragment = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uCover;
  uniform vec2 uPointer;
  uniform float uHover;
  uniform float uBend;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - 0.5) * uCover + 0.5;

    vec2 toPointer = vUv - uPointer;
    float dist = length(toPointer);
    float ripple = sin(dist * 30.0 - uTime * 6.0) * exp(-dist * 5.0) * 0.02 * uHover;
    uv += normalize(toPointer + 1e-5) * ripple;
    uv = (uv - 0.5) * (1.0 - 0.06 * uHover) + 0.5;

    float shift = abs(uBend) * 0.06 + uHover * 0.003;
    gl_FragColor = vec4(
      texture2D(uTexture, uv + vec2(0.0, shift)).r,
      texture2D(uTexture, uv).g,
      texture2D(uTexture, uv - vec2(0.0, shift)).b,
      1.0
    );
  }
`;

export const inkSimFragment = /* glsl */ `
  uniform sampler2D uPrev;
  uniform vec2 uTexel;
  uniform vec2 uPointer;
  uniform vec2 uPointerVelocity;
  uniform float uAspect;
  uniform float uTime;
  uniform float uDissipation;
  varying vec2 vUv;

  void main() {
    vec2 flow = vec2(
      sin(vUv.y * 7.0 + uTime * 0.7),
      cos(vUv.x * 7.0 - uTime * 0.6)
    ) * 0.0012;
    vec2 p = vUv - flow;

    float blurred = (
      texture2D(uPrev, p).r * 4.0 +
      texture2D(uPrev, p + vec2(uTexel.x, 0.0)).r +
      texture2D(uPrev, p - vec2(uTexel.x, 0.0)).r +
      texture2D(uPrev, p + vec2(0.0, uTexel.y)).r +
      texture2D(uPrev, p - vec2(0.0, uTexel.y)).r
    ) / 8.0;

    vec2 d = (vUv - uPointer) * vec2(uAspect, 1.0);
    float strength = clamp(length(uPointerVelocity) * 60.0, 0.0, 1.0);
    float splat = exp(-dot(d, d) / 0.0016) * strength;

    gl_FragColor = vec4(min(blurred * uDissipation + splat, 1.0), 0.0, 0.0, 1.0);
  }
`;

export const inkDisplayFragment = /* glsl */ `
  uniform sampler2D uInk;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float ink = smoothstep(0.02, 0.8, texture2D(uInk, vUv).r);
    gl_FragColor = vec4(uColor, ink * 0.85);
  }
`;

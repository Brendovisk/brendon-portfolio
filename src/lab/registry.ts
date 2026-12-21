export const CATEGORIES = ["Physics", "Cursor", "Text", "WebGL", "Transitions"] as const;
export type EffectCategory = (typeof CATEGORIES)[number];

export type EffectMeta = {
  slug: string;
  title: string;
  summary: string;
  category: EffectCategory;
  /** npm packages the standalone file imports, besides react. */
  deps: readonly string[];
  /** What to do with it, shown on the preview. */
  interaction: string;
};

export const EFFECTS: readonly EffectMeta[] = [
  {
    slug: "physics-type",
    title: "Type you can throw",
    summary: "Real DOM letters driven by a Matter.js world. Grab, throw, stack.",
    category: "Physics",
    deps: ["matter-js"],
    interaction: "Drag and throw the letters",
  },
  {
    slug: "physics-pile",
    title: "Falling tags",
    summary: "Labels drop into a pile when they scroll into view, then stay grabbable.",
    category: "Physics",
    deps: ["matter-js"],
    interaction: "Grab a tag, or replay the drop",
  },
  {
    slug: "magnetic-button",
    title: "Magnetic button",
    summary: "The button leans toward the cursor and snaps back with an elastic ease.",
    category: "Cursor",
    deps: ["gsap", "@gsap/react"],
    interaction: "Move near the button",
  },
  {
    slug: "image-trail",
    title: "Image trail",
    summary: "Prints follow the cursor, one per stride, then sink away.",
    category: "Cursor",
    deps: ["gsap", "@gsap/react"],
    interaction: "Move across the frame",
  },
  {
    slug: "spotlight-reveal",
    title: "Spotlight reveal",
    summary: "A circular mask uncovers a second, inverted layer under the cursor.",
    category: "Cursor",
    deps: ["gsap", "@gsap/react"],
    interaction: "Move to look, press to widen",
  },
  {
    slug: "tilt-card",
    title: "Tilt card",
    summary: "A card turns in 3D toward the pointer, with layered depth and a moving glare.",
    category: "Cursor",
    deps: ["gsap", "@gsap/react"],
    interaction: "Hover the card",
  },
  {
    slug: "text-scramble",
    title: "Scramble text",
    summary: "Words decode from random characters into the next word, on a loop.",
    category: "Text",
    deps: ["gsap", "@gsap/react"],
    interaction: "Hover to scramble now",
  },
  {
    slug: "split-reveal",
    title: "Split line reveal",
    summary: "SplitText masks each line and lifts the words in as the block enters view.",
    category: "Text",
    deps: ["gsap", "@gsap/react"],
    interaction: "Scroll it into view, or replay",
  },
  {
    slug: "velocity-marquee",
    title: "Velocity marquee",
    summary: "Two endless rows that speed up and skew with how fast you scroll.",
    category: "Text",
    deps: ["gsap", "@gsap/react"],
    interaction: "Scroll or swipe",
  },
  {
    slug: "image-distortion",
    title: "Rippled image",
    summary: "A WebGL image that ripples under the pointer and splits its colour channels.",
    category: "WebGL",
    deps: [],
    interaction: "Hover the image",
  },
  {
    slug: "ink-cursor",
    title: "Ink cursor",
    summary: "A ping-pong simulation leaves red ink that drifts and fades behind the pointer.",
    category: "WebGL",
    deps: [],
    interaction: "Move across the frame",
  },
  {
    slug: "liquid-gradient",
    title: "Liquid gradient",
    summary: "Domain-warped noise in a fragment shader, stirred by the pointer.",
    category: "WebGL",
    deps: [],
    interaction: "Move to stir",
  },
  {
    slug: "ascii-field",
    title: "ASCII field",
    summary: "A shader renders a moving field as glyphs picked from a font atlas.",
    category: "WebGL",
    deps: [],
    interaction: "Move to push the field",
  },
  {
    slug: "grid-distortion",
    title: "Grid distortion",
    summary: "A coarse displacement grid follows the pointer's speed and relaxes back.",
    category: "WebGL",
    deps: [],
    interaction: "Swipe across the image",
  },
  {
    slug: "counter-loader",
    title: "Counter loader",
    summary: "A count from 000 to 100, then the cover lifts off the page.",
    category: "Transitions",
    deps: ["gsap", "@gsap/react"],
    interaction: "Replay the load",
  },
  {
    slug: "curtain-transition",
    title: "Curtain transition",
    summary: "A labelled curtain covers the page, the route swaps, the curtain leaves.",
    category: "Transitions",
    deps: ["gsap", "@gsap/react"],
    interaction: "Click a link in the frame",
  },
];

export function getEffect(slug: string): EffectMeta | undefined {
  return EFFECTS.find((effect) => effect.slug === slug);
}

export function effectsByCategory(): { category: EffectCategory; effects: EffectMeta[] }[] {
  return CATEGORIES.map((category) => ({
    category,
    effects: EFFECTS.filter((effect) => effect.category === category),
  })).filter((group) => group.effects.length > 0);
}

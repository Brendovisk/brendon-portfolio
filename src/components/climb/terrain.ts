import { borderBoxes, inkBand, intersect, thicken, isBackdrop, mergeLines, rotationOf, type Box } from "./climb-math";

const MIN_SIZE = 4;
// Below this a turned element is read as straight: a hair of tilt isn't worth a slanted ledge.
const MIN_ANGLE = 0.01;
const CLEAR = new Set(["transparent", "rgba(0, 0, 0, 0)"]);
const UNBOUNDED = 1e7;
// A filled box thinner than MIN_SIZE is a line when it's at least this long.
const MIN_LINE = 10;
const CONTENT = "img, video, canvas, svg, picture";

// Thin filled lines (crop marks, rules) are thickened to this many px, and are solid only from above.
const HAIRLINE = 6;
// The pieces of one line (links, emphasis) within this many px join into one ledge.
const MERGE_GAP = 8;
// Lines of text this many px tall or less are solid only from above, like thin lines; big type stays a wall.
const SMALL_TEXT = 30;

// The canvas measures a line's letters; a browser without one keeps the whole line box.
function inkOf(styleOf: (el: Element) => CSSStyleDeclaration): (el: Element, text: string, line: Box) => Box {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return (_el, _text, line) => line;
  const fonts = new Map<Element, { ascent: number; descent: number } | null>();
  return (el, text, line) => {
    const style = styleOf(el);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const shown = style.textTransform === "uppercase" ? text.toUpperCase() : text;
    const ink = ctx.measureText(shown.trim());
    if (!fonts.has(el)) {
      const font = ink.fontBoundingBoxAscent
        ? { ascent: ink.fontBoundingBoxAscent, descent: ink.fontBoundingBoxDescent }
        : null;
      fonts.set(el, font);
    }
    const font = fonts.get(el);
    return font
      ? inkBand(line, font, { ascent: ink.actualBoundingBoxAscent, descent: ink.actualBoundingBoxDescent })
      : line;
  };
}

const visible = (el: Element) =>
  !el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true });

/**
 * The solid parts of the page, in page coordinates. Fixed and sticky elements move with the screen, so
 * they're left out, as is anything marked `data-climb-ignore`. The borders of an element marked `data-climb-ledge`
 * are solid only from above, so a rule across the page is a ledge, not a ceiling. A turned element (the physics letters and
 * piles) counts as one tilted box, text and all. A big filled box with content in it is a section's
 * background, not a wall. Everything is cut to what its ancestors' overflow lets show.
 */
export function readTerrain(root: HTMLElement = document.body): Box[] {
  const sx = window.scrollX;
  const sy = window.scrollY;
  const toPage = (r: DOMRect): Box => ({
    left: r.left + sx,
    top: r.top + sy,
    right: r.right + sx,
    bottom: r.bottom + sy,
  });
  const big = (r: DOMRect) => r.width >= MIN_SIZE && r.height >= MIN_SIZE;
  const styles = new Map<Element, CSSStyleDeclaration>();
  const styleOf = (el: Element) => {
    const known = styles.get(el);
    if (known) return known;
    const style = getComputedStyle(el);
    styles.set(el, style);
    return style;
  };

  const ignored = new Map<Element, boolean>();
  const isIgnored = (el: Element): boolean => {
    const known = ignored.get(el);
    if (known !== undefined) return known;
    const style = styleOf(el);
    const own = el.hasAttribute("data-climb-ignore") || style.position === "fixed" || style.position === "sticky";
    const result = own || (el.parentElement ? isIgnored(el.parentElement) : false);
    ignored.set(el, result);
    return result;
  };

  const turned = new Map<Element, Element | null>();
  const turnedAncestor = (el: Element): Element | null => {
    const known = turned.get(el);
    if (known !== undefined) return known;
    const own = Math.abs(rotationOf(styleOf(el).transform)) > MIN_ANGLE ? el : null;
    const result = own ?? (el.parentElement && el.parentElement !== root ? turnedAncestor(el.parentElement) : null);
    turned.set(el, result);
    return result;
  };
  // What `el` lets its contents show, in page coordinates, its ancestors' clipping included; null when nothing
  // clips. Screen-reader-only text is clipped by its own element to a pixel, so text is cut by its parent.
  const clips = new Map<Element, Box | null>();
  const clipInside = (el: Element | null): Box | null => {
    if (!el || el === document.documentElement) return null;
    const known = clips.get(el);
    if (known !== undefined) return known;
    const style = styleOf(el);
    const clipsX = style.overflowX !== "visible";
    const clipsY = style.overflowY !== "visible";
    let own: Box | null = null;
    if (clipsX || clipsY) {
      const r = toPage(el.getBoundingClientRect());
      own = {
        left: clipsX ? r.left : -UNBOUNDED,
        right: clipsX ? r.right : UNBOUNDED,
        top: clipsY ? r.top : -UNBOUNDED,
        bottom: clipsY ? r.bottom : UNBOUNDED,
      };
    }
    const above = clipInside(el.parentElement);
    const result = above && own ? (intersect(above, own) ?? { left: 0, top: 0, right: 0, bottom: 0 }) : (above ?? own);
    clips.set(el, result);
    return result;
  };
  const cut = (clip: Box | null, box: Box): Box | null => {
    const part = clip ? intersect(box, clip) : box;
    return part && part.right - part.left >= MIN_SIZE && part.bottom - part.top >= MIN_SIZE ? part : null;
  };
  const shown = (el: Element, box: Box) => cut(clipInside(el.parentElement), box);

  const tilted = new Set<Element>();
  const tiltedBox = (el: Element): Box => {
    const rect = el.getBoundingClientRect();
    const w = el instanceof HTMLElement ? el.offsetWidth : rect.width;
    const h = el instanceof HTMLElement ? el.offsetHeight : rect.height;
    const cx = (rect.left + rect.right) / 2 + sx;
    const cy = (rect.top + rect.bottom) / 2 + sy;
    return {
      left: cx - w / 2,
      right: cx + w / 2,
      top: cy - h / 2,
      bottom: cy + h / 2,
      angle: rotationOf(styleOf(el).transform),
    };
  };

  const lines: Box[] = [];
  const inked = inkOf(styleOf);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!el || !node.textContent?.trim() || isIgnored(el) || !visible(el)) continue;
    const turnedEl = turnedAncestor(el);
    if (turnedEl) {
      tilted.add(turnedEl);
      continue;
    }
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      // Each line is cut to the letters of the whole node, the tallest and deepest of which it may not hold.
      const line = big(rect) && cut(clipInside(el), inked(el, node.textContent, toPage(rect)));
      if (line) lines.push(line);
    }
  }

  const blocks: Box[] = [];
  const pageColor = styleOf(root).backgroundColor;
  for (const el of root.querySelectorAll("*")) {
    if (isIgnored(el)) continue;
    const rect = el.getBoundingClientRect();
    const line = !big(rect) && Math.min(rect.width, rect.height) > 0 && Math.max(rect.width, rect.height) >= MIN_LINE;
    if (!big(rect) && !line) continue;
    const turnedEl = turnedAncestor(el);
    if (turnedEl && turnedEl !== el) continue;
    const media = el.tagName === "IMG" || el.tagName === "VIDEO";
    // The WebGL stage draws over an image after hiding it with an inline opacity of 0, so that one still counts.
    // The type portrait hides its source image with a class: there the glyphs are the picture, not a wall.
    const drawnOver = media && el instanceof HTMLElement && el.style.opacity === "0";
    if (!drawnOver && !visible(el)) continue;
    // Until it's ready (its photo still loading) the type portrait shows that photo; the glyphs aren't a wall.
    if (media && el.parentElement?.querySelector(":scope > canvas")) continue;
    const style = styleOf(el);
    const filled = media || (!CLEAR.has(style.backgroundColor) && style.backgroundColor !== pageColor);
    if (line) {
      const hairline = filled && shown(el, thicken(toPage(rect), HAIRLINE));
      if (hairline) blocks.push({ ...hairline, oneWay: true });
      continue;
    }
    const box = shown(el, toPage(rect));
    if (!box) continue;
    if (filled && (media || !isBackdrop(box, !!el.textContent?.trim() || !!el.querySelector(CONTENT)))) {
      if (turnedEl) tilted.add(el);
      else blocks.push(box);
      continue;
    }
    if (!turnedEl) {
      const ledge = el.hasAttribute("data-climb-ledge");
      for (const side of borderBoxes(toPage(rect), {
        top: parseFloat(style.borderTopWidth) || 0,
        right: parseFloat(style.borderRightWidth) || 0,
        bottom: parseFloat(style.borderBottomWidth) || 0,
        left: parseFloat(style.borderLeftWidth) || 0,
      })) {
        const cut = shown(el, side);
        if (cut) blocks.push(ledge ? { ...cut, oneWay: true } : cut);
      }
    }
  }

  return [
    ...mergeLines(lines, MERGE_GAP).map((line) =>
      line.bottom - line.top <= SMALL_TEXT ? { ...line, oneWay: true } : line,
    ),
    ...blocks,
    ...[...tilted].map(tiltedBox),
  ];
}

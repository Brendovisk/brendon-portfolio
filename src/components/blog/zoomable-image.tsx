"use client";

import { useCallback, useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import Image, { type StaticImageData } from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { matches, REDUCED_MOTION } from "@/lib/media";

export type ZoomLabels = { expand: string; close: string };

type Props = {
  src: StaticImageData;
  alt: string;
  sizes: string;
  className?: string;
  labels?: ZoomLabels;
};

/** The transform that lays `image`, untransformed, exactly over `target`. */
export function overlay(target: DOMRect, image: DOMRect) {
  return {
    x: target.left - image.left,
    y: target.top - image.top,
    scaleX: target.width / image.width,
    scaleY: target.height / image.height,
  };
}

export type View = { scale: number; x: number; y: number };
type Point = { x: number; y: number };
type Box = { left: number; top: number; width: number; height: number };

export const MAX_ZOOM = 4;
const IDENTITY: View = { scale: 1, x: 0, y: 0 };

/**
 * `from` zoomed by `spread` (fingers' distance now / at the start), so the point under the fingers' first
 * midpoint `start` follows them to `mid`. `box` is the zoomed element's untransformed box; it scales from
 * its top left.
 */
export function pinchView(from: View, start: Point, mid: Point, spread: number, box: Box): View {
  const scale = Math.min(MAX_ZOOM, Math.max(1, from.scale * spread));
  const px = (start.x - box.left - from.x) / from.scale;
  const py = (start.y - box.top - from.y) / from.scale;
  return { scale, x: mid.x - box.left - scale * px, y: mid.y - box.top - scale * py };
}

/** Keeps a zoomed image over the screen: no gap at an edge once it's wider (or taller) than the screen, and fully on it while it's not. */
export function clampView(view: View, box: Box, screen: { width: number; height: number }): View {
  const axis = (t: number, start: number, size: number, room: number) => {
    const a = -start;
    const b = room - start - size * view.scale;
    return Math.min(Math.max(a, b), Math.max(Math.min(a, b), t));
  };
  return {
    scale: view.scale,
    x: axis(view.x, box.left, box.width, screen.width),
    y: axis(view.y, box.top, box.height, screen.height),
  };
}

export function ZoomableImage({
  src,
  alt,
  sizes,
  className,
  labels = { expand: "Expand image", close: "Close" },
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const large = useRef<HTMLImageElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const view = useRef<View>(IDENTITY);
  const dragged = useRef(false);
  const closing = useRef(false);
  const lenis = useLenis();
  const { contextSafe } = useGSAP({ scope: root });

  // getBoundingClientRect includes a running tween's transform, so the large copy is measured without it.
  const fromThumb = useCallback(() => {
    const image = large.current!;
    const transform = image.style.transform;
    image.style.transform = "none";
    const at = overlay(thumb.current!.getBoundingClientRect(), image.getBoundingClientRect());
    image.style.transform = transform;
    return at;
  }, []);

  const setView = useCallback((next: View) => {
    view.current = next;
    gsap.set(lens.current, { ...next, transformOrigin: "0 0" });
  }, []);

  const resetView = useCallback(() => {
    gsap.killTweensOf(lens.current);
    view.current = IDENTITY;
    gsap.set(lens.current, { clearProps: "transform" });
  }, []);

  const open = useCallback(() => {
    const image = large.current!;
    resetView();
    const shown = thumb.current!.querySelector("img")?.currentSrc;
    // The page's copy is already loaded: it shows through until the sharper one arrives.
    if (shown) image.style.backgroundImage = `url("${shown}")`;
    closing.current = false;
    dialog.current!.showModal();
    lenis?.lock();
    thumb.current!.style.visibility = "hidden";
    contextSafe(() => {
      gsap.killTweensOf([image, shade.current]);
      if (matches(REDUCED_MOTION)) {
        gsap.set(image, { clearProps: "transform" });
        gsap.set(shade.current, { opacity: 1 });
        return;
      }
      gsap.fromTo(
        image,
        { ...fromThumb(), transformOrigin: "0 0" },
        { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.6, ease: "expo.out" },
      );
      gsap.fromTo(shade.current, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" });
    })();
  }, [contextSafe, fromThumb, lenis, resetView]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    resetView();
    const done = () => {
      thumb.current!.style.visibility = "";
      dialog.current!.close();
      lenis?.unlock();
    };
    if (matches(REDUCED_MOTION)) return done();
    contextSafe(() => {
      gsap.killTweensOf([large.current, shade.current]);
      gsap.to(shade.current, { opacity: 0, duration: 0.35, ease: "power2.in" });
      gsap.to(large.current, { ...fromThumb(), duration: 0.45, ease: "expo.inOut", onComplete: done });
    })();
  }, [contextSafe, fromThumb, lenis, resetView]);

  // The browser's own pinch zooms the whole page, so the dialog takes every gesture itself and zooms only the
  // image. Lenis is told to leave its touches alone (locked, it would cancel them all), and the listeners are
  // added by hand because React's touch and wheel listeners are passive.
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    type Gesture = { from: View; start: Point; spread?: number };
    let gesture: Gesture | null = null;
    const box = () => {
      const node = lens.current!;
      const parent = node.parentElement!.getBoundingClientRect();
      return {
        left: parent.left + node.offsetLeft,
        top: parent.top + node.offsetTop,
        width: node.offsetWidth,
        height: node.offsetHeight,
      };
    };
    const screen = () => ({ width: window.innerWidth, height: window.innerHeight });
    const mid = (t: TouchList): Point => ({
      x: (t[0].clientX + t[1].clientX) / 2,
      y: (t[0].clientY + t[1].clientY) / 2,
    });
    const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
    const begin = (t: TouchList) => {
      gesture =
        t.length >= 2
          ? { from: view.current, start: mid(t), spread: gap(t) }
          : t.length === 1 && view.current.scale > 1
            ? { from: view.current, start: { x: t[0].clientX, y: t[0].clientY } }
            : null;
    };
    const settle = contextSafe(() => {
      if (view.current.scale > 1.05) return;
      view.current = IDENTITY;
      if (matches(REDUCED_MOTION)) gsap.set(lens.current, { x: 0, y: 0, scale: 1 });
      else gsap.to(lens.current, { x: 0, y: 0, scale: 1, duration: 0.3, ease: "power3.out" });
    });

    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 1) dragged.current = false;
      gsap.killTweensOf(lens.current);
      begin(e.touches);
    };
    const onMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      if (!gesture) return;
      const t = e.touches;
      if (gesture.spread && t.length >= 2) {
        dragged.current = true;
        setView(
          clampView(pinchView(gesture.from, gesture.start, mid(t), gap(t) / gesture.spread, box()), box(), screen()),
        );
      } else if (!gesture.spread) {
        const dx = t[0].clientX - gesture.start.x;
        const dy = t[0].clientY - gesture.start.y;
        if (Math.hypot(dx, dy) > 6) dragged.current = true;
        setView(clampView({ ...gesture.from, x: gesture.from.x + dx, y: gesture.from.y + dy }, box(), screen()));
      }
    };
    const onEnd = (e: TouchEvent) => {
      begin(e.touches);
      if (!e.touches.length) settle();
    };
    // A trackpad pinch arrives as a wheel with ctrlKey.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const at = { x: e.clientX, y: e.clientY };
      setView(clampView(pinchView(view.current, at, at, Math.exp(-e.deltaY / 100), box()), box(), screen()));
    };
    // Safari zooms the page on its own gesture events, whatever happens to the touches.
    const onGesture = (e: Event) => e.preventDefault();

    el.addEventListener("touchstart", onStart, { passive: false });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("gesturestart", onGesture);
    el.addEventListener("gesturechange", onGesture);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("gesturestart", onGesture);
      el.removeEventListener("gesturechange", onGesture);
    };
  }, [contextSafe, setView]);

  return (
    <div ref={root}>
      <button
        ref={thumb}
        type="button"
        aria-haspopup="dialog"
        aria-label={`${labels.expand}: ${alt}`}
        onClick={open}
        className="block w-full cursor-zoom-in"
      >
        <Image src={src} alt={alt} sizes={sizes} className={className} />
      </button>
      <dialog
        ref={dialog}
        aria-label={alt}
        data-lenis-prevent-touch
        onClick={(e) => {
          if (dragged.current) {
            dragged.current = false;
            return;
          }
          if (e.target !== large.current) close();
        }}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none cursor-zoom-out touch-none items-center justify-center overflow-hidden bg-transparent p-0 backdrop:bg-transparent open:flex"
      >
        <div ref={shade} aria-hidden className="absolute inset-0 bg-ink/95" />
        <div ref={lens} className="relative">
          <Image
            ref={large}
            src={src}
            alt=""
            sizes="100vw"
            style={{ width: `min(100vw - 2.5rem, (100dvh - 5rem) * ${src.width / src.height})` }}
            className="block h-auto max-w-none cursor-default border-2 border-metal bg-cover"
          />
        </div>
        <button
          type="button"
          aria-label={labels.close}
          onClick={close}
          className="absolute top-3 right-3 p-2 text-paper hover:text-stock md:top-6 md:right-8"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path d="M5 5l14 14M19 5L5 19" strokeLinecap="square" />
          </svg>
        </button>
      </dialog>
    </div>
  );
}

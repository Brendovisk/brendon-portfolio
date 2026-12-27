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

  const open = useCallback(() => {
    const image = large.current!;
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
  }, [contextSafe, fromThumb, lenis]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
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
  }, [contextSafe, fromThumb, lenis]);

  // A locked Lenis cancels every touch move, pinches included, so it leaves the dialog's touches alone and
  // only one finger is stopped here, so it can't scroll the page behind. React adds touch listeners passive.
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const pan = (e: TouchEvent) => {
      if (e.touches.length < 2 && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", pan, { passive: false });
    return () => el.removeEventListener("touchmove", pan);
  }, []);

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
          if (e.target !== large.current) close();
        }}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none cursor-zoom-out items-center justify-center overflow-hidden bg-transparent p-0 backdrop:bg-transparent open:flex"
      >
        <div ref={shade} aria-hidden className="absolute inset-0 bg-ink/95" />
        <Image
          ref={large}
          src={src}
          alt=""
          sizes="100vw"
          style={{ width: `min(100vw - 2.5rem, (100dvh - 5rem) * ${src.width / src.height})` }}
          className="relative h-auto max-w-none cursor-default border-2 border-metal bg-cover"
        />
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

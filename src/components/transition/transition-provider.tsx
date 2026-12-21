"use client";

import { createContext, use, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";
import { REDUCED_MOTION, matches } from "@/lib/media";

type TransitionContextValue = {
  /** Returns false when the link should navigate normally (same page). */
  navigate: (href: string, label?: string) => boolean;
};

const TransitionContext = createContext<TransitionContextValue | null>(null);

export function useTransitionRouter() {
  const context = use(TransitionContext);
  if (!context) throw new Error("useTransitionRouter must be used inside <TransitionProvider>");
  return context;
}

export function labelFromHref(href: string): string {
  const segment = href.split(/[?#]/)[0].split("/").filter(Boolean).pop();
  return segment ? segment.replace(/-/g, " ") : "Home";
}

const pathOf = (href: string) => href.split(/[?#]/)[0] || "/";

const EASE = "expo.inOut";

export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const lenis = useLenis();
  const lenisRef = useRef(lenis);

  const overlayRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const pendingPath = useRef<string | null>(null);
  const busy = useRef(true);
  const [label, setLabel] = useState("");

  const { contextSafe } = useGSAP(
    () => {
      const overlay = overlayRef.current;
      const counter = counterRef.current;
      if (!overlay || !counter) return;

      const reduced = matches(REDUCED_MOTION);
      const progress = { value: 0 };
      const ready = Promise.all([
        document.fonts?.ready,
        new Promise<void>((resolve) => {
          if (document.readyState === "complete") resolve();
          else window.addEventListener("load", () => resolve(), { once: true });
        }),
      ]);

      const tl = gsap.timeline({ paused: true });
      tl.to(progress, {
        value: 100,
        duration: reduced ? 0 : 1.6,
        ease: "power2.inOut",
        onUpdate: () => {
          counter.textContent = String(Math.round(progress.value)).padStart(3, "0");
        },
      });
      tl.to(
        overlay,
        reduced ? { autoAlpha: 0, duration: 0.3 } : { yPercent: -100, duration: 1.1, ease: EASE },
        reduced ? ">" : "+=0.15",
      );
      tl.set(counter, { autoAlpha: 0 });
      tl.call(() => {
        busy.current = false;
        lenisRef.current?.start();
        ScrollTrigger.refresh();
      });

      ready.then(() => tl.play());
    },
    { scope: overlayRef },
  );

  useEffect(() => {
    lenisRef.current = lenis;
    if (busy.current) lenis?.stop();
  }, [lenis]);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay || pendingPath.current !== pathname) return;
    pendingPath.current = null;

    const reduced = matches(REDUCED_MOTION);
    const reveal = contextSafe(() =>
      gsap
        .timeline({
          onComplete: () => {
            busy.current = false;
            lenisRef.current?.start();
            ScrollTrigger.refresh();
          },
        })
        .to(overlay, reduced ? { autoAlpha: 0, duration: 0.2 } : { yPercent: -100, duration: 0.9, ease: EASE }),
    );
    reveal();
  }, [pathname, contextSafe]);

  const navigate = useCallback(
    (href: string, nextLabel?: string) => {
      const overlay = overlayRef.current;
      if (pathOf(href) === pathname) return false;
      if (!overlay || busy.current) return true;
      busy.current = true;
      setLabel(nextLabel ?? labelFromHref(href));
      lenisRef.current?.stop();

      const reduced = matches(REDUCED_MOTION);
      const cover = contextSafe(() =>
        gsap
          .timeline({
            onComplete: () => {
              lenisRef.current?.scrollTo(0, { immediate: true, force: true });
              pendingPath.current = pathOf(href);
              router.push(href, { scroll: false });
            },
          })
          .set(overlay, reduced ? { yPercent: 0, autoAlpha: 0 } : { yPercent: 100, autoAlpha: 1 })
          .to(overlay, reduced ? { autoAlpha: 1, duration: 0.2 } : { yPercent: 0, duration: 0.8, ease: EASE }),
      );
      cover();
      return true;
    },
    [contextSafe, pathname, router],
  );

  return (
    <TransitionContext value={{ navigate }}>
      {children}
      <div
        ref={overlayRef}
        data-loader
        aria-hidden
        className="fixed inset-0 z-50 flex items-end justify-between bg-foreground p-6 font-mono text-xs tracking-widest text-background uppercase md:p-10"
      >
        <span className="font-display text-[22vw] leading-none font-extrabold tracking-tight md:text-[16vw]">
          <span ref={counterRef}>000</span>
          {label && <span className="block text-[0.35em] leading-tight">{label}</span>}
        </span>
        <span>Brendon Franco</span>
      </div>
    </TransitionContext>
  );
}

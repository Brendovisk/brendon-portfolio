"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = {
  label?: string;
  /** Seconds the count takes. */
  duration?: number;
  cover?: string;
  ink?: string;
  page?: string;
  pageText?: string;
};

/**
 * A loader that counts 000 to 100, then lifts away. On a real site, gate the
 * lift on document.fonts.ready and the window load event as well.
 */
export default function CounterLoader({
  label = "Brendon Franco",
  duration = 1.6,
  cover = "#e8412e",
  ink = "#141210",
  page = "#141210",
  pageText = "#ecebe7",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState(0);

  useGSAP(
    () => {
      const el = coverRef.current;
      const count = countRef.current;
      if (!el || !count) return;

      const mm = gsap.matchMedia();
      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" },
        (context) => {
          const { motion } = context.conditions as { motion: boolean };
          const progress = { value: 0 };
          const tl = gsap.timeline();
          gsap.set(el, { yPercent: 0, autoAlpha: 1 });
          if (motion) {
            tl.to(progress, {
              value: 100,
              duration,
              ease: "power2.inOut",
              onUpdate: () => {
                count.textContent = String(Math.round(progress.value)).padStart(3, "0");
              },
            })
              .to(count, { yPercent: -110, duration: 0.5, ease: "power3.in" }, "+=0.15")
              .to(el, { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "-=0.2");
          } else {
            count.textContent = "100";
            tl.to(el, { autoAlpha: 0, duration: 0.4, delay: 0.3 });
          }
        },
      );
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [run, duration], revertOnUpdate: true },
  );

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        background: page,
        containerType: "inline-size",
      }}
    >
      <div style={{ display: "grid", placeItems: "center", height: "100%", color: pageText }}>
        <p style={{ margin: 0, fontWeight: 800, fontSize: "9cqw", textTransform: "uppercase" }}>Page ready</p>
      </div>
      <div
        ref={coverRef}
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          padding: "4cqw",
          background: cover,
          color: ink,
        }}
      >
        <span style={{ display: "block", overflow: "hidden", fontWeight: 800, fontSize: "24cqw", lineHeight: 0.8 }}>
          <span ref={countRef} style={{ display: "block" }}>
            000
          </span>
        </span>
        <span style={{ fontWeight: 700, fontSize: "max(14px, 2.2cqw)" }}>{label}</span>
      </div>
      <button
        type="button"
        onClick={() => setRun((n) => n + 1)}
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          zIndex: 1,
          padding: "6px 12px",
          border: `1px solid ${pageText}`,
          background: page,
          color: pageText,
          fontWeight: 600,
          fontSize: 14,
          lineHeight: 1,
          cursor: "pointer",
        }}
      >
        Replay
      </button>
    </div>
  );
}

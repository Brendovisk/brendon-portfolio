"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

type Props = {
  text?: string;
  color?: string;
  background?: string;
};

/** Each line is masked and its words rise into place when the block scrolls into view. */
export default function SplitReveal({
  text = "Motion should explain, not decorate. Every frame on screen has to earn its place.",
  color = "#ecebe7",
  background = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const replayRef = useRef<() => void>(() => {});

  useGSAP(
    () => {
      const root = rootRef.current;
      const el = textRef.current;
      if (!root || !el) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        let reveal: gsap.core.Tween | undefined;
        const split = SplitText.create(el, {
          type: "lines,words",
          mask: "lines",
          // Re-split when the container resizes, so line breaks stay true.
          autoSplit: true,
          onSplit(self) {
            reveal = gsap.from(self.words, {
              yPercent: 120,
              rotate: 6,
              duration: 1,
              ease: "expo.out",
              stagger: 0.04,
              scrollTrigger: { trigger: root, start: "top 80%", toggleActions: "play none none reverse" },
            });
            return reveal;
          },
        });
        replayRef.current = () => reveal?.restart();
        return () => {
          split.revert();
          replayRef.current = () => {};
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [text], revertOnUpdate: true },
  );

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        display: "grid",
        alignContent: "center",
        width: "100%",
        height: "100%",
        padding: "8%",
        boxSizing: "border-box",
        background,
        color,
        overflow: "hidden",
        containerType: "inline-size",
      }}
    >
      <p
        ref={textRef}
        style={{ margin: 0, fontWeight: 700, fontSize: "7cqw", lineHeight: 1.02, letterSpacing: "-0.02em" }}
      >
        {text}
      </p>
      <button
        type="button"
        onClick={() => replayRef.current()}
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          padding: "6px 12px",
          border: `1px solid ${color}`,
          background: "transparent",
          color,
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

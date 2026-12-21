"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrambleTextPlugin);

type Props = {
  words?: string[];
  /** Characters to scramble through: a string, or "upperCase" / "lowerCase". */
  chars?: string;
  /** Seconds each word holds before the next scramble. */
  hold?: number;
  color?: string;
  background?: string;
};

const WORDS = ["Frontend", "Motion", "Physics", "WebGL", "Craft"];

/** Words that decode from random characters into the next one, on a loop. Hover to scramble now. */
export default function TextScramble({
  words = WORDS,
  chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=?",
  hold = 1.4,
  color = "#ecebe7",
  background = "#141210",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const root = rootRef.current;
      const text = textRef.current;
      if (!root || !text || !contextSafe) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        let index = 0;
        const loop = gsap.timeline({ repeat: -1 });
        words.forEach((_, i) => {
          loop.to(text, {
            duration: 1,
            delay: hold,
            ease: "none",
            scrambleText: { text: words[(i + 1) % words.length], chars, revealDelay: 0.35, speed: 0.5 },
            onComplete: () => {
              index = (i + 1) % words.length;
            },
          });
        });

        const onEnter = contextSafe(() => {
          loop.pause();
          gsap.to(text, {
            duration: 0.8,
            ease: "none",
            scrambleText: { text: words[index], chars, speed: 0.8 },
            onComplete: () => void loop.resume(),
          });
        });
        root.addEventListener("pointerenter", onEnter);
        return () => root.removeEventListener("pointerenter", onEnter);
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [words.join(), chars, hold], revertOnUpdate: true },
  );

  return (
    <div
      ref={rootRef}
      style={{
        display: "grid",
        placeItems: "center",
        width: "100%",
        height: "100%",
        background,
        color,
        overflow: "hidden",
        containerType: "inline-size",
      }}
    >
      <span
        ref={textRef}
        aria-hidden
        style={{ fontWeight: 800, fontSize: "15cqw", lineHeight: 1, textTransform: "uppercase", whiteSpace: "nowrap" }}
      >
        {words[0]}
      </span>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        {words.join(", ")}
      </span>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Page = { label: string; heading: string };

type Props = {
  pages?: Page[];
  curtain?: string;
  ink?: string;
  page?: string;
  pageText?: string;
};

const PAGES: Page[] = [
  { label: "Home", heading: "Hello" },
  { label: "Work", heading: "Selected work" },
  { label: "About", heading: "About me" },
];

/**
 * A page transition: a labelled curtain rises over the page, the content swaps
 * while it is covered, then the curtain leaves upward. In an app, swap the
 * route (router.push) where this swaps state, and reveal once the new path renders.
 */
export default function CurtainTransition({
  pages = PAGES,
  curtain = "#e8412e",
  ink = "#141210",
  page = "#141210",
  pageText = "#ecebe7",
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);
  const busy = useRef(false);

  // The resting position is set through GSAP, not an inline transform: GSAP would parse a CSS
  // translateY(100%) into pixels and stack yPercent on top, leaving the curtain off by a full height.
  const { contextSafe } = useGSAP(
    () => {
      gsap.set(curtainRef.current, { yPercent: 100 });
    },
    { scope: rootRef },
  );

  // contextSafe runs at click time so the timeline joins the component's context and dies with it.
  const go = (index: number) =>
    contextSafe(() => {
      const el = curtainRef.current;
      const label = labelRef.current;
      if (!el || !label || busy.current || index === current) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setCurrent(index);
        return;
      }

      busy.current = true;
      label.textContent = pages[index].label;
      gsap
        .timeline({
          onComplete: () => {
            busy.current = false;
          },
        })
        // An ease-out cover answers the click at once; an in-out ease would idle for its first third.
        .fromTo(el, { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: "power3.out" })
        .fromTo(label, { yPercent: 110 }, { yPercent: 0, duration: 0.5, ease: "expo.out" }, "-=0.25")
        .add(() => setCurrent(index))
        .to(label, { yPercent: -110, duration: 0.4, ease: "power3.in" }, "+=0.25")
        .to(el, { yPercent: -100, duration: 0.75, ease: "power3.inOut" }, "-=0.15");
    })();

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        background: page,
        color: pageText,
        containerType: "inline-size",
      }}
    >
      <nav style={{ display: "flex", gap: "3cqw", padding: "3cqw 4cqw" }}>
        {pages.map((p, i) => (
          <button
            key={p.label}
            type="button"
            aria-current={i === current ? "page" : undefined}
            onClick={() => go(i)}
            style={{
              padding: 0,
              border: 0,
              background: "none",
              color: i === current ? curtain : pageText,
              fontWeight: 600,
              fontSize: "max(14px, 2.4cqw)",
              textDecoration: i === current ? "underline" : "none",
              textUnderlineOffset: "0.3em",
              cursor: "pointer",
            }}
          >
            {p.label}
          </button>
        ))}
      </nav>
      <p
        style={{
          margin: 0,
          padding: "4cqw",
          fontWeight: 800,
          fontSize: "13cqw",
          lineHeight: 0.85,
          textTransform: "uppercase",
        }}
      >
        {pages[current].heading}
      </p>
      <div
        ref={curtainRef}
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "flex-end",
          padding: "4cqw",
          background: curtain,
          color: ink,
        }}
      >
        <span
          style={{
            display: "block",
            overflow: "hidden",
            fontWeight: 800,
            fontSize: "16cqw",
            lineHeight: 0.85,
            textTransform: "uppercase",
          }}
        >
          <span ref={labelRef} style={{ display: "block" }} />
        </span>
      </div>
    </div>
  );
}

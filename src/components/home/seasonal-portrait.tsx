"use client";

import { useSyncExternalStore } from "react";
import { Grain } from "@/components/home/proof-sheet";
import { AsciiPortrait } from "@/components/webgl/ascii-portrait";
import { DEFAULT_PORTRAIT, PORTRAITS, portraitFor } from "@/content/portraits";
import { site } from "@/content/site";
import { portraitPreview, subscribePortraitPreview } from "@/lib/portrait-preview";

const byId = (id: string) => PORTRAITS.find((portrait) => portrait.id === id) ?? DEFAULT_PORTRAIT;
const today = () => portraitFor(new Date(), portraitPreview()).id;
// The season follows the visitor's own date, so the server renders the default and the browser picks.
const server = () => DEFAULT_PORTRAIT.id;

export function SeasonalPortrait() {
  const portrait = byId(useSyncExternalStore(subscribePortraitPreview, today, server));

  return (
    <AsciiPortrait
      key={portrait.id}
      src={portrait.image}
      alt={`Portrait of ${site.name}`}
      sizes="(min-width: 1024px) 30vw, 100vw"
      // Frames the photo from just above the head (16% down) to the chest (80%), so it's enlarged 1 / 0.64. Phones get a 10:11 box, a little narrower than the frame, so the face spans the screen.
      // Zero height with a min-height over 100%: the portrait spans past its two rows without adding to their height, lifted a seventh of its height to centre on them.
      className="aspect-[10/11] overflow-hidden lg:overflow-x-visible lg:overflow-y-clip [--portrait-crop:0.16] [--portrait-zoom:1.5625] md:w-3/4 md:justify-self-end lg:w-auto lg:justify-self-auto lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:-ml-[62%] lg:aspect-auto lg:h-0 lg:min-h-[140%] lg:-translate-y-[calc(100%/7)]"
      // On desktop the type draws past the box's sides, as wide as the bust (0.89 × the box's height), so the bust runs off the page edge instead of being cut.
      canvasClassName="lg:right-auto lg:left-1/2 lg:aspect-[0.89] lg:w-auto lg:-translate-x-1/2"
      imageClassName="absolute top-0 left-1/2 h-full w-auto max-w-none origin-top -translate-x-1/2 translate-y-[calc(var(--portrait-crop)*var(--portrait-zoom)*-100%)] scale-(--portrait-zoom)"
    >
      {portrait.edition && (
        <figcaption className="pointer-events-none absolute top-[6%] right-0 isolate bg-stock px-1.5 py-4 text-xs font-semibold tracking-[0.2em] text-ink uppercase [writing-mode:vertical-rl] lg:top-[14%]">
          {portrait.edition}
          <Grain />
        </figcaption>
      )}
    </AsciiPortrait>
  );
}

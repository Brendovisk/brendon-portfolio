import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { CropMarks } from "./proof-sheet";

// Out where the crop marks sit: their offset plus the box's 10px (md: 14px) border. -3px centres a tick on the
// 6px divider.
const TICKS = [
  "-bottom-[3px] -left-[30px] h-px w-3 md:-left-[46px] md:w-5",
  "-bottom-[3px] -right-[30px] h-px w-3 md:-right-[46px] md:w-5",
];

export function WhatIDo() {
  return (
    <section aria-labelledby="what-i-do" className="px-5 pt-20 pb-28 md:px-10 md:pt-28 md:pb-40">
      <div className="grid gap-10 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-12">
        <h2
          id="what-i-do"
          className="font-condensed text-[clamp(3rem,8vw,7.5rem)] leading-[0.85] font-extrabold uppercase"
        >
          What <br />I do
        </h2>
        <div className="relative">
          <CropMarks />
          <ul className="border-[10px] border-lead md:border-[14px]">
            {site.whatIDo.map((item, index) => (
              <li
                key={item}
                className="relative border-b-[6px] border-metal px-5 py-5 text-[clamp(1.5rem,2.6vw,2.4rem)] leading-[1.08] font-semibold tracking-[-0.01em] last:border-b-0 md:px-8 md:py-7"
              >
                {item}
                {index < site.whatIDo.length - 1 &&
                  TICKS.map((tick) => (
                    <span
                      key={tick}
                      data-crop-mark
                      aria-hidden
                      className={cn("pointer-events-none absolute bg-lead", tick)}
                    />
                  ))}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

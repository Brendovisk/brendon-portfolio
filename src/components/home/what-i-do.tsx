import { site } from "@/content/site";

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
        <ul className="border-[10px] border-lead md:border-[14px]">
          {site.whatIDo.map((item) => (
            <li
              key={item}
              className="border-b-[6px] border-metal px-5 py-5 text-[clamp(1.5rem,2.6vw,2.4rem)] leading-[1.08] font-semibold tracking-[-0.01em] last:border-b-0 md:px-8 md:py-7"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

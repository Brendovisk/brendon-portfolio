import { site } from "@/content/site";
import { SeasonalPortrait } from "./seasonal-portrait";

export function Statement() {
  const [lead, ...rest] = site.about;

  return (
    <section
      aria-label="About"
      className="grid gap-16 px-5 py-28 md:px-10 md:py-44 lg:grid-cols-12 lg:overflow-x-clip lg:gap-x-10 lg:gap-y-24"
    >
      <p className="max-w-[22ch] text-[clamp(2rem,4.6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.02em] text-balance lg:relative lg:z-10 lg:col-span-8">
        {lead}
      </p>
      <SeasonalPortrait />
      <div className="grid gap-8 text-xl leading-snug text-lead md:grid-cols-3 md:gap-10 lg:relative lg:z-10 lg:col-span-8">
        {rest.map((line) => (
          <p key={line} className="max-w-[28ch]">
            {line}
          </p>
        ))}
      </div>
    </section>
  );
}

import portrait from "@/assets/portrait.png";
import { AsciiPortrait } from "@/components/webgl/ascii-portrait";
import { site } from "@/content/site";

export function Statement() {
  const [lead, ...rest] = site.about;

  return (
    <section
      aria-label="About"
      className="grid gap-16 px-5 py-28 md:grid-cols-12 md:gap-x-10 md:gap-y-24 md:px-10 md:py-44"
    >
      <p className="max-w-[22ch] text-[clamp(2rem,4.6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.02em] text-balance md:relative md:z-10 md:col-span-8">
        {lead}
      </p>
      <AsciiPortrait
        src={portrait}
        alt={`Portrait of ${site.name}`}
        sizes="(min-width: 768px) 30vw, 100vw"
        // Zero height with a min-height over 100%: the portrait spans past its two rows without adding to their height, lifted a seventh of its height to centre on them.
        className="md:col-span-4 md:col-start-9 md:row-span-2 md:-ml-[62%] md:h-0 md:min-h-[140%] md:-translate-y-[calc(100%/7)] md:overflow-hidden md:[--portrait-zoom:1.38]"
        imageClassName="md:absolute md:top-0 md:left-1/2 md:h-full md:w-auto md:max-w-none md:-translate-x-1/2 md:origin-top md:scale-[1.38]"
      />
      <div className="grid gap-8 text-xl leading-snug text-lead md:relative md:z-10 md:col-span-8 md:grid-cols-3 md:gap-10">
        {rest.map((line) => (
          <p key={line} className="max-w-[28ch]">
            {line}
          </p>
        ))}
      </div>
    </section>
  );
}

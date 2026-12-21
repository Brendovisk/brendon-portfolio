import { site } from "@/content/site";

export function Statement() {
  const [lead, ...rest] = site.about;

  return (
    <section aria-label="About" className="px-5 py-28 md:px-10 md:py-44">
      <p className="max-w-[22ch] text-[clamp(2rem,4.6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.02em] text-balance">
        {lead}
      </p>
      <div className="mt-16 grid gap-8 text-xl leading-snug text-lead md:mt-24 md:ml-[33%] md:grid-cols-3 md:gap-10">
        {rest.map((line) => (
          <p key={line} className="max-w-[28ch]">
            {line}
          </p>
        ))}
      </div>
    </section>
  );
}

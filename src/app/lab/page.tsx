import type { Metadata } from "next";
import { SiteFooter } from "@/components/home/site-footer";
import { SiteHeader } from "@/components/home/site-header";
import { EffectCard } from "@/components/lab/effect-card";
import { cn } from "@/lib/cn";
import { effectsByCategory } from "@/lab/registry";
import { getEffectPrompt, getEffectSource } from "@/lab/source";

export const metadata: Metadata = {
  title: "Lab — Brendon Franco",
  description:
    "A working collection of motion and WebGL effects: live demos, standalone React source and prompts for AI agents.",
  alternates: { canonical: "/lab" },
};

export default function LabPage() {
  return (
    <>
      <SiteHeader />
      <main className="px-5 pt-16 pb-24 md:px-10 md:pt-24 md:pb-36">
        <header className="grid gap-8 md:grid-cols-[1fr_minmax(18rem,26rem)] md:items-end md:gap-10">
          <h1 className="font-condensed text-[clamp(4.25rem,15vw,14rem)] leading-[0.82] font-extrabold uppercase">
            Lab
          </h1>
          <p className="text-xl leading-snug text-lead">
            A working collection of the motion I build. Every piece runs live, opens full size, and comes with its
            source file and a prompt you can hand to an AI agent.
          </p>
        </header>

        {effectsByCategory().map(({ category, effects }) => (
          <section
            key={category}
            aria-labelledby={`category-${category}`}
            className="mt-24 border-t-[10px] border-lead pt-8 md:mt-40 md:border-t-[14px] md:pt-12"
          >
            <h2
              id={`category-${category}`}
              className="font-condensed text-[clamp(3rem,8vw,7.5rem)] leading-[0.85] font-extrabold uppercase"
            >
              {category}
            </h2>
            <ul className="mt-14 grid gap-20 md:mt-20 md:grid-cols-12 md:gap-x-16 md:gap-y-28">
              {effects.map((effect, i) => (
                <li
                  key={effect.slug}
                  className={cn("md:col-span-6", i % 2 === 1 && "md:col-span-5 md:col-start-8 md:mt-32")}
                >
                  <EffectCard
                    effect={effect}
                    source={getEffectSource(effect.slug)}
                    prompt={getEffectPrompt(effect.slug)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}

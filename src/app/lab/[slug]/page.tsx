import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/home/site-header";
import { EffectDetails, EffectDetailsFallback } from "@/components/lab/effect-details";
import { TransitionLink } from "@/components/transition/transition-link";
import { EFFECTS, getEffect } from "@/lab/registry";

export function generateStaticParams() {
  return EFFECTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/lab/[slug]">): Promise<Metadata> {
  const effect = getEffect((await params).slug);
  if (!effect) return {};
  return {
    title: `${effect.title} — Lab — Brendon Franco`,
    description: `${effect.summary} Live demo, standalone React source and an AI-agent prompt.`,
    alternates: { canonical: `/lab/${effect.slug}` },
  };
}

export default function EffectPage({ params }: PageProps<"/lab/[slug]">) {
  return (
    <>
      <SiteHeader />
      <main className="px-5 pt-12 pb-24 md:px-10 md:pt-20 md:pb-36">
        <TransitionLink
          href="/lab"
          transitionLabel="Lab"
          className="text-lg font-semibold decoration-2 underline-offset-[0.3em] hover:underline"
        >
          All effects
        </TransitionLink>
        <div className="mt-8 md:mt-12">
          <Suspense fallback={<EffectDetailsFallback />}>
            <EffectDetails params={params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

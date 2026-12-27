import { notFound } from "next/navigation";
import { getEffect } from "@/lab/registry";
import { getEffectPrompt, getEffectSource, highlightSource } from "@/lab/source";
import { EffectView } from "./effect-view";
import { HighlightedCode } from "./highlighted-code";

type Props = {
  params: Promise<{ slug: string }>;
};

/**
 * Reads the slug inside its own Suspense boundary, so the route's shell is shared
 * by every effect link and navigations paint at once.
 */
export async function EffectDetails({ params }: Props) {
  const { slug } = await params;
  const effect = getEffect(slug);
  if (!effect) notFound();

  const source = getEffectSource(slug);
  return (
    <EffectView
      effect={effect}
      source={source}
      highlightedSource={<HighlightedCode lines={await highlightSource(source)} />}
      prompt={getEffectPrompt(slug)}
    />
  );
}

/** Holds the space of the title, tab bar and preview while the effect streams in. */
export function EffectDetailsFallback() {
  return <div aria-hidden className="h-[calc(56dvh+16rem)] md:h-[calc(min(68dvh,760px)+16rem)]" />;
}

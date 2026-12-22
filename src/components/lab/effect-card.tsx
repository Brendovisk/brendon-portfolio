import { ProofSheet } from "@/components/home/proof-sheet";
import { TransitionLink } from "@/components/transition/transition-link";
import type { EffectMeta } from "@/lab/registry";
import { CopyButton } from "./copy-button";
import { LivePreview } from "./live-preview";

type Props = {
  effect: EffectMeta;
  source: string;
  prompt: string;
};

const action = "text-base font-semibold decoration-2 underline-offset-[0.3em] hover:underline md:text-lg";

export function EffectCard({ effect, source, prompt }: Props) {
  const href = `/lab/${effect.slug}`;

  return (
    <article aria-labelledby={`${effect.slug}-title`}>
      <ProofSheet variant="frame">
        <LivePreview slug={effect.slug} className="aspect-[4/3]" />
      </ProofSheet>
      <h3 id={`${effect.slug}-title`} className="mt-8 text-2xl font-bold md:mt-12 md:text-3xl">
        <TransitionLink href={href} transitionLabel="Lab" className="hover:text-stock">
          {effect.title}
        </TransitionLink>
      </h3>
      <p className="mt-1 max-w-[40ch] text-lg leading-snug text-lead">{effect.summary}</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <TransitionLink href={href} transitionLabel="Lab" className={action} aria-label={`Expand ${effect.title}`}>
          Expand
        </TransitionLink>
        <CopyButton text={source} label="Copy .tsx" subject={effect.title} className={action} />
        <CopyButton text={prompt} label="Copy prompt" subject={effect.title} className={action} />
      </div>
    </article>
  );
}

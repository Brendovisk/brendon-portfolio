import { Suspense } from "react";
import { EffectDetails, EffectDetailsFallback } from "@/components/lab/effect-details";
import { EffectModal } from "@/components/lab/effect-modal";
import { EFFECTS } from "@/lab/registry";

export function generateStaticParams() {
  return EFFECTS.map(({ slug }) => ({ slug }));
}

export default function EffectOverlay({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <EffectModal labelledBy="effect-title">
      <Suspense fallback={<EffectDetailsFallback />}>
        <EffectDetails params={params} headingLevel={2} headingId="effect-title" />
      </Suspense>
    </EffectModal>
  );
}

"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { EffectMeta } from "@/lab/registry";
import { cn } from "@/lib/cn";
import { CopyButton } from "./copy-button";
import { LivePreview } from "./live-preview";

type Props = {
  effect: EffectMeta;
  source: string;
  prompt: string;
  /** h1 on the effect's own page, h2 inside the overlay. */
  headingLevel?: 1 | 2;
  headingId?: string;
};

const TABS = ["Preview", "Code", "Prompt"] as const;
type Tab = (typeof TABS)[number];

const action = "text-base font-semibold decoration-2 underline-offset-[0.3em] hover:underline md:text-lg";

export function EffectView({ effect, source, prompt, headingLevel = 1, headingId }: Props) {
  const [tab, setTab] = useState<Tab>("Preview");
  const id = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const deps = ["react", ...effect.deps].join(", ");

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = TABS.indexOf(tab);
    const next =
      e.key === "ArrowRight"
        ? (current + 1) % TABS.length
        : e.key === "ArrowLeft"
          ? (current - 1 + TABS.length) % TABS.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? TABS.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next]);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="flex flex-col">
      <header className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end md:gap-10">
        <Heading
          id={headingId}
          className="font-condensed text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.85] font-extrabold uppercase"
        >
          {effect.title}
        </Heading>
        <div className="max-w-[40ch] text-lg leading-snug">
          <p>{effect.summary}</p>
          <p className="mt-2 text-lead">Uses {deps}</p>
        </div>
      </header>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t-2 border-metal pt-4 md:mt-12">
        <div role="tablist" aria-label="View" onKeyDown={onKeyDown} className="flex gap-6 md:gap-8">
          {TABS.map((name, i) => (
            <button
              key={name}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-${name}-tab`}
              aria-selected={tab === name}
              aria-controls={`${id}-${name}-panel`}
              tabIndex={tab === name ? 0 : -1}
              onClick={() => setTab(name)}
              className={cn(
                "cursor-pointer text-lg font-semibold underline-offset-[0.3em] md:text-xl",
                tab === name ? "underline decoration-[3px]" : "text-lead hover:text-paper",
              )}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <CopyButton text={source} label="Copy .tsx" subject={effect.title} className={action} />
          <CopyButton text={prompt} label="Copy prompt" subject={effect.title} className={action} />
        </div>
      </div>

      {TABS.map((name) => (
        <div
          key={name}
          role="tabpanel"
          id={`${id}-${name}-panel`}
          aria-labelledby={`${id}-${name}-tab`}
          hidden={tab !== name}
          className="mt-6"
        >
          {tab !== name ? null : name === "Preview" ? (
            <>
              <LivePreview
                eager
                slug={effect.slug}
                className="h-[56dvh] min-h-72 md:h-[min(68dvh,760px)] md:min-h-80"
              />
              <p className="mt-3 text-lg text-lead">{effect.interaction}</p>
            </>
          ) : (
            <pre
              tabIndex={0}
              aria-label={name === "Code" ? `${effect.slug}.tsx` : `${effect.slug}.md`}
              className="h-[56dvh] min-h-72 md:h-[min(68dvh,760px)] md:min-h-80 overflow-auto p-5 font-mono text-sm leading-relaxed text-paper shadow-[inset_0_0_0_2px_var(--metal)] md:p-8"
            >
              <code>{name === "Code" ? source : prompt}</code>
            </pre>
          )}
        </div>
      ))}
    </div>
  );
}

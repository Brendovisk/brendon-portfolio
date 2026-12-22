import type { Metadata } from "next";
import { SiteHeader } from "@/components/home/site-header";
import { GridPoster } from "@/components/lab/grid-poster";
import { TransitionLink } from "@/components/transition/transition-link";

export const metadata: Metadata = {
  title: "Page not found — Brendon Franco",
};

const action = "text-lg font-semibold decoration-2 underline-offset-[0.3em] hover:underline md:text-xl";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex min-h-[calc(100dvh-4rem)] flex-col justify-between gap-10 px-5 pt-10 pb-8 md:px-10 md:pt-12 md:pb-12">
        <div className="flex flex-1 items-center justify-center">
          <GridPoster label="404" className="aspect-[4/3] w-full md:h-[min(60dvh,44rem)] md:w-auto" />
        </div>
        <div className="flex flex-col gap-6 border-t-[3px] border-metal pt-6 md:flex-row md:items-end md:justify-between">
          <h1 className="max-w-[24ch] text-2xl leading-tight font-bold md:text-4xl">
            This page doesn’t exist, or it moved.
          </h1>
          <nav aria-label="Ways back" className="flex gap-6 md:gap-10">
            <TransitionLink href="/" transitionLabel="Home" className={action}>
              Back home
            </TransitionLink>
            <TransitionLink href="/lab" transitionLabel="Lab" className={action}>
              Browse the Lab
            </TransitionLink>
          </nav>
        </div>
      </main>
    </>
  );
}

import { TransitionLink } from "@/components/transition/transition-link";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col justify-between px-6 py-10 md:px-10">
      <p className="font-mono text-xs tracking-widest text-muted uppercase">
        Frontend Engineer
      </p>
      <h1 className="font-display text-[14vw] leading-[0.85] font-extrabold tracking-tight">
        Brendon
        <br />
        Franco
      </h1>
      <TransitionLink
        href="/lab"
        transitionLabel="Motion lab"
        className="font-mono text-xs tracking-widest uppercase underline-offset-4 hover:text-accent hover:underline"
      >
        Motion lab →
      </TransitionLink>
    </main>
  );
}

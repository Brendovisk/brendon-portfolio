import type { Metadata } from "next";
import { PhysicsLetters } from "@/components/motion/physics-letters";
import { PhysicsPile } from "@/components/motion/physics-pile";
import { TransitionLink } from "@/components/transition/transition-link";
import { DistortedImage } from "@/components/webgl/distorted-image";

export const metadata: Metadata = {
  title: "Lab — Brendon Franco",
  robots: { index: false },
};

const PROJECTS = ["01", "02", "03"];

const STACK = [
  "Next.js",
  "TypeScript",
  "React",
  "Node.js",
  "Tailwind",
  "MongoDB",
  "AWS",
  "Linux",
  "Jest",
  "GitHub",
  "GSAP",
  "WebGL",
];

function SectionLabel({ index, title }: { index: string; title: string }) {
  return (
    <header className="flex items-baseline justify-between border-t border-foreground/15 pt-4 font-mono text-xs tracking-widest text-muted uppercase">
      <span>{index}</span>
      <span>{title}</span>
    </header>
  );
}

export default function LabPage() {
  return (
    <main className="flex flex-col gap-24 px-6 py-10 md:px-10">
      <nav className="flex justify-between font-mono text-xs tracking-widest uppercase">
        <TransitionLink href="/" className="hover:text-accent">
          ← Home
        </TransitionLink>
        <span className="text-muted">Lab</span>
      </nav>

      <section className="flex flex-col gap-6">
        <SectionLabel index="01" title="Physics letters — drag & throw" />
        <PhysicsLetters
          text="BRENDON"
          className="h-[80dvh] font-display text-[18vw] leading-none font-extrabold"
        />
      </section>

      <section className="flex flex-col gap-6">
        <SectionLabel index="02" title="Image distortion — hover & scroll" />
        <div className="grid gap-6 md:grid-cols-3">
          {PROJECTS.map((n) => (
            <figure key={n} className="flex flex-col gap-3">
              <DistortedImage
                src={`/lab/project-${n}.svg`}
                alt={`Placeholder project ${n}`}
                width={1200}
                height={1500}
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption className="font-mono text-xs tracking-widest text-muted uppercase">
                Project {n}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <SectionLabel index="03" title="Ink cursor — move the mouse anywhere" />
        <p className="max-w-xl text-2xl text-muted">
          The ink trail runs on the shared WebGL stage behind every page. Desktop pointers only.
        </p>
      </section>

      <footer className="flex flex-col gap-6">
        <SectionLabel index="04" title="Physics footer — the stack drops in" />
        <PhysicsPile items={STACK} label="Stack" className="h-[60dvh] text-lg md:text-2xl" />
      </footer>
    </main>
  );
}

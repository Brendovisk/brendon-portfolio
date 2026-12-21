import { TransitionLink } from "@/components/transition/transition-link";
import { DistortedImage } from "@/components/webgl/distorted-image";
import { cn } from "@/lib/cn";
import { ProofSheet } from "./proof-sheet";

const PROOFS = [
  {
    src: "/proofs/letters.svg",
    title: "Type you can throw",
    body: "Matter.js bodies synced to real DOM letters.",
    place: "md:col-span-7",
  },
  {
    src: "/proofs/ink.svg",
    title: "Ink cursor",
    body: "A half-float fluid trail on the shared WebGL stage.",
    place: "md:col-span-4 md:col-start-9 md:mt-48",
  },
  {
    src: "/proofs/ripple.svg",
    title: "Bending images",
    body: "A shader that reads scroll velocity and the pointer.",
    place: "md:col-span-5 md:col-start-6 md:mt-24",
  },
];

export function LabProofs() {
  return (
    <section aria-labelledby="lab-title" className="px-5 pt-20 pb-28 md:px-10 md:pt-28 md:pb-40">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2
          id="lab-title"
          className="font-condensed text-[clamp(3rem,8vw,7.5rem)] leading-[0.85] font-extrabold uppercase"
        >
          Lab
        </h2>
        <p className="max-w-[34ch] text-xl leading-snug text-lead">
          The site is the proof: every effect on it is built from scratch and runs live in the lab.
        </p>
      </div>
      <ul className="mt-14 grid gap-16 md:mt-20 md:grid-cols-12 md:gap-x-10 md:gap-y-0">
        {PROOFS.map((proof) => (
          <li key={proof.src} className={cn(proof.place)}>
            <TransitionLink href="/lab" transitionLabel="Lab" className="group block">
              <ProofSheet variant="frame">
                <DistortedImage
                  src={proof.src}
                  alt=""
                  width={1200}
                  height={900}
                  className="aspect-[4/3] w-full object-cover"
                />
              </ProofSheet>
              <h3 className="mt-8 text-2xl font-bold group-hover:text-stock md:mt-12 md:text-3xl">{proof.title}</h3>
              <p className="mt-1 max-w-[36ch] text-lg text-lead">{proof.body}</p>
            </TransitionLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

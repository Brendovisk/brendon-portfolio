import { Experience } from "@/components/home/experience";
import { Hero } from "@/components/home/hero";
import { LabProofs } from "@/components/home/lab-proofs";
import { SiteFooter } from "@/components/home/site-footer";
import { SiteHeader } from "@/components/home/site-header";
import { Statement } from "@/components/home/statement";
import { Testimonials } from "@/components/home/testimonials";
import { WhatIDo } from "@/components/home/what-i-do";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Statement />
        <WhatIDo />
        <Experience />
        <LabProofs />
        <Testimonials />
      </main>
      <SiteFooter />
    </>
  );
}

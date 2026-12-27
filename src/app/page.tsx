import type { Metadata } from "next";
import { Experience } from "@/components/home/experience";
import { Hero } from "@/components/home/hero";
import { LabProofs } from "@/components/home/lab-proofs";
import { LatestPosts } from "@/components/home/latest-posts";
import { SiteFooter } from "@/components/home/site-footer";
import { SiteHeader } from "@/components/home/site-header";
import { Statement } from "@/components/home/statement";
import { Testimonials } from "@/components/home/testimonials";
import { WhatIDo } from "@/components/home/what-i-do";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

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
        <LatestPosts />
        <Testimonials />
      </main>
      <SiteFooter rule={false} climb />
    </>
  );
}

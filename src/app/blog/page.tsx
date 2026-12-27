import type { Metadata } from "next";
import { PostList } from "@/components/blog/post-list";
import { SiteFooter } from "@/components/home/site-footer";
import { SiteHeader } from "@/components/home/site-header";
import { BLOG_DESCRIPTION, postsByDate } from "@/blog/posts";

export const metadata: Metadata = {
  title: "Blog — Brendon Franco",
  description: BLOG_DESCRIPTION,
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function BlogPage() {
  return (
    <>
      <SiteHeader />
      <main className="px-5 pt-16 pb-24 md:px-10 md:pt-24 md:pb-36">
        <header className="grid gap-8 md:grid-cols-[1fr_minmax(18rem,26rem)] md:items-end md:gap-10">
          <h1 className="font-condensed text-[clamp(4.25rem,15vw,14rem)] leading-[0.82] font-extrabold uppercase">
            Blog
          </h1>
          <p className="text-xl leading-snug text-lead">{BLOG_DESCRIPTION}</p>
        </header>
        <PostList posts={postsByDate()} className="mt-16 md:mt-24" />
      </main>
      <SiteFooter />
    </>
  );
}

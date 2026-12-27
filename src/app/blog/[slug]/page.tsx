import { Suspense } from "react";
import type { Metadata } from "next";
import { PostArticle, PostArticleFallback } from "@/components/blog/post-article";
import { SiteFooter } from "@/components/home/site-footer";
import { SiteHeader } from "@/components/home/site-header";
import { postMetadata } from "@/blog/metadata";
import { POSTS } from "@/blog/posts";

export function generateStaticParams() {
  return POSTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  return postMetadata((await params).slug);
}

export default function PostPage({ params }: { params: Promise<{ slug: string; lang?: string }> }) {
  return (
    <>
      <SiteHeader />
      <main className="px-5 pt-12 pb-24 md:px-10 md:pt-20 md:pb-36">
        <Suspense fallback={<PostArticleFallback />}>
          <PostArticle params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

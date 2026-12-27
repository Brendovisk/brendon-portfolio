import type { Metadata } from "next";
import { postMetadata } from "@/blog/metadata";
import { translationParams } from "@/blog/posts";
import PostPage from "../page";

export function generateStaticParams() {
  return translationParams();
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]/[lang]">): Promise<Metadata> {
  const { slug, lang } = await params;
  return postMetadata(slug, lang);
}

export default PostPage;

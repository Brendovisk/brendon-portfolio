import type { MetadataRoute } from "next";
import { languages } from "@/blog/metadata";
import { editionsOf, POSTS } from "@/blog/posts";
import { site } from "@/content/site";
import { EFFECTS } from "@/lab/registry";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, priority: 1 },
    { url: `${site.url}/lab`, priority: 0.8 },
    ...EFFECTS.map(({ slug }) => ({ url: `${site.url}/lab/${slug}`, priority: 0.5 })),
    { url: `${site.url}/blog`, priority: 0.8 },
    ...POSTS.flatMap((post) => {
      const editions = editionsOf(post);
      const alternates =
        editions.length > 1
          ? { languages: Object.fromEntries(Object.entries(languages(editions)).map(([l, p]) => [l, site.url + p])) }
          : undefined;
      return editions.map(({ path }) => ({
        url: site.url + path,
        lastModified: post.date,
        priority: 0.6,
        ...(alternates && { alternates }),
      }));
    }),
  ];
}

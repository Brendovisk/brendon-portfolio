import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { EFFECTS } from "@/lab/registry";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, priority: 1 },
    { url: `${site.url}/lab`, priority: 0.8 },
    ...EFFECTS.map(({ slug }) => ({ url: `${site.url}/lab/${slug}`, priority: 0.5 })),
  ];
}

import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { EFFECTS } from "@/lab/registry";
import robots from "./robots";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists the home page, the Lab and every effect on the site's domain", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toEqual([site.url, `${site.url}/lab`, ...EFFECTS.map(({ slug }) => `${site.url}/lab/${slug}`)]);
  });
});

describe("robots", () => {
  it("allows everything and points to the sitemap", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: `${site.url}/sitemap.xml` });
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";

export const BLOG_DESCRIPTION = "Notes on engineering, AI and the way I work, plus whatever else is on my mind.";

export type Translation = {
  /** BCP 47 tag; lowercased, it's the translation's URL segment, as in /blog/<slug>/pt-br. */
  lang: string;
  title: string;
  summary: string;
};

export type Post = {
  slug: string;
  title: string;
  summary: string;
  /** YYYY-MM-DD, the day it's published. */
  date: string;
  /** BCP 47 tag; English when left out. */
  lang?: string;
  /** Each body is posts/<slug>.<lang>.mdx, beside the original. */
  translations?: readonly Translation[];
};

export type Edition = Translation & {
  slug: string;
  date: string;
  path: string;
  file: string;
};

// Only published posts belong here: drafts stay out of the repo, which is public.
export const POSTS: readonly Post[] = [
  {
    slug: "building-a-portfolio-website",
    title: "Building a portfolio website",
    summary: "From a mental library of Awwwards references to a site with a Lab, easter eggs and a page you can climb.",
    date: "2026-12-27",
    translations: [
      {
        lang: "pt-BR",
        title: "Construindo um site de portfólio",
        summary:
          "De uma biblioteca mental de referências do Awwwards a um site com Lab, easter eggs e uma página para escalar.",
      },
    ],
  },
];

export function postsByDate(posts: readonly Post[] = POSTS): Post[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function getPost(slug: string): Post | undefined {
  return POSTS.find((post) => post.slug === slug);
}

export const DEFAULT_LANG = "en";

const segment = (lang: string) => lang.toLowerCase();

/** The original first. */
export function editionsOf(post: Post): Edition[] {
  const { slug, date } = post;
  const original = { lang: post.lang ?? DEFAULT_LANG, title: post.title, summary: post.summary };
  return [
    { ...original, slug, date, path: `/blog/${slug}`, file: slug },
    ...(post.translations ?? []).map((t) => ({
      ...t,
      slug,
      date,
      path: `/blog/${slug}/${segment(t.lang)}`,
      file: `${slug}.${t.lang}`,
    })),
  ];
}

/** `lang` is a URL segment (pt-br), not a tag; without it, the original. */
export function getEdition(slug: string, lang?: string): Edition | undefined {
  const post = getPost(slug);
  if (!post) return undefined;
  const [original, ...translations] = editionsOf(post);
  return lang === undefined ? original : translations.find((t) => segment(t.lang) === lang);
}

export function translationParams(posts: readonly Post[] = POSTS): { slug: string; lang: string }[] {
  return posts.flatMap(({ slug, translations = [] }) => translations.map((t) => ({ slug, lang: segment(t.lang) })));
}

type Copy = {
  minRead: (minutes: number) => string;
  allPosts: string;
  readIn: string;
  locale: string;
  image: { expand: string; close: string };
};

const COPY: Record<string, Copy> = {
  en: {
    minRead: (n) => `${n} min read`,
    allPosts: "All posts",
    readIn: "Read in English",
    locale: "en-US",
    image: { expand: "Expand image", close: "Close" },
  },
  "pt-BR": {
    minRead: (n) => `${n} min de leitura`,
    allPosts: "Todos os posts",
    readIn: "Ler em português",
    locale: "pt-BR",
    image: { expand: "Ampliar imagem", close: "Fechar" },
  },
};

/** `readIn` labels the link to this language from another. */
export function copyFor(lang: string): Copy {
  return COPY[lang] ?? COPY[DEFAULT_LANG];
}

// The date is a calendar day, not a moment: read and shown in UTC so it never shifts a day for the reader.
const day = (date: string) => new Date(`${date}T00:00:00Z`);
export function formatDate(date: string, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(day(date));
}

const SHORT_MONTH = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

export function dateParts(date: string): { day: string; month: string; year: string } {
  const [year, , dayOfMonth] = date.split("-");
  return { day: String(Number(dayOfMonth)), month: SHORT_MONTH.format(day(date)), year };
}

export function rssDate(date: string): string {
  return day(date).toUTCString();
}

/** Minutes to read an MDX source, leaving out its imports and exports. */
export function readingTime(source: string, wordsPerMinute = 230): number {
  const words = source
    .split("\n")
    .filter((line) => !/^(import|export)\s/.test(line))
    .join(" ")
    .replace(/[#>*_`[\]()|-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / wordsPerMinute));
}

// Read at build time while the pages prerender.
export function getPostSource(file: string): string {
  return readFileSync(path.join(process.cwd(), "src/blog/posts", `${file}.mdx`), "utf8");
}

export function escapeXml(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!,
  );
}

import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  copyFor,
  dateParts,
  editionsOf,
  escapeXml,
  formatDate,
  getEdition,
  getPost,
  POSTS,
  postsByDate,
  readingTime,
  rssDate,
  translationParams,
  type Post,
} from "./posts";

const post = (slug: string, date: string, title = slug): Post => ({ slug, title, summary: "", date });

describe("POSTS", () => {
  it("gives every post a body, a unique URL-safe slug and a real calendar date", () => {
    const slugs = POSTS.map(({ slug }) => slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const { slug, date } of POSTS) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(existsSync(path.join(process.cwd(), "src/blog/posts", `${slug}.mdx`))).toBe(true);
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
    }
  });

  it("gives every translation a body and its own title and summary", () => {
    for (const { slug, title, translations = [] } of POSTS) {
      for (const translation of translations) {
        expect(existsSync(path.join(process.cwd(), "src/blog/posts", `${slug}.${translation.lang}.mdx`))).toBe(true);
        expect(translation.title).not.toBe(title);
      }
    }
  });
});

describe("editions", () => {
  const translated: Post = {
    ...post("notes", "2026-02-01", "Notes"),
    translations: [{ lang: "pt-BR", title: "Notas", summary: "Resumo" }],
  };

  it("lists the original, then each translation at its lowercase language under the post's URL", () => {
    expect(editionsOf(translated).map(({ lang, path, file, title }) => ({ lang, path, file, title }))).toEqual([
      { lang: "en", path: "/blog/notes", file: "notes", title: "Notes" },
      { lang: "pt-BR", path: "/blog/notes/pt-br", file: "notes.pt-BR", title: "Notas" },
    ]);
    expect(editionsOf({ ...post("solo", "2026-02-01"), lang: "pt-BR" })).toHaveLength(1);
    expect(translationParams([translated, post("solo", "2026-02-01")])).toEqual([{ slug: "notes", lang: "pt-br" }]);
  });

  it("finds the original without a language, a translation by its segment, and nothing else", () => {
    const [first] = POSTS;
    expect(getEdition(first.slug)?.path).toBe(`/blog/${first.slug}`);
    expect(getEdition(first.slug, "pt-br")?.lang).toBe("pt-BR");
    expect(getEdition(first.slug, "pt-BR")).toBeUndefined();
    expect(getEdition(first.slug, "fr")).toBeUndefined();
    expect(getEdition("no-such-post")).toBeUndefined();
  });

  it("words the page around a post in its language, falling back to English", () => {
    expect(copyFor("pt-BR").minRead(9)).toBe("9 min de leitura");
    expect(copyFor("pt-BR").readIn).toBe("Ler em português");
    expect(copyFor("en").minRead(9)).toBe("9 min read");
    expect(copyFor("fr").allPosts).toBe("All posts");
  });
});

describe("postsByDate", () => {
  it("puts the newest first, and same-day posts by title", () => {
    const posts = [
      post("old", "2026-01-02"),
      post("b", "2026-03-01"),
      post("new", "2026-05-09"),
      post("a", "2026-03-01"),
    ];
    expect(postsByDate(posts).map(({ slug }) => slug)).toEqual(["new", "a", "b", "old"]);
    expect(posts[0].slug).toBe("old");
  });
});

describe("getPost", () => {
  it("finds a post by its slug, and nothing for an unknown one", () => {
    expect(getPost(POSTS[0].slug)).toBe(POSTS[0]);
    expect(getPost("no-such-post")).toBeUndefined();
  });
});

describe("dates", () => {
  it("shows the calendar day as written, whatever the reader's time zone", () => {
    expect(formatDate("2026-01-01")).toBe("January 1, 2026");
    expect(formatDate("2026-12-27", "pt-BR")).toBe("27 de dezembro de 2026");
    expect(rssDate("2026-12-26")).toBe("Sat, 26 Dec 2026 00:00:00 GMT");
    expect(dateParts("2026-01-01")).toEqual({ day: "1", month: "Jan", year: "2026" });
    expect(dateParts("2026-12-26")).toEqual({ day: "26", month: "Dec", year: "2026" });
  });
});

describe("readingTime", () => {
  it("counts the words at 230 a minute, leaving out imports and exports, and is never under a minute", () => {
    const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");
    expect(readingTime(words(460))).toBe(2);
    expect(readingTime(`import Demo from "./demo";\nexport const x = 1;\n${words(230)}`)).toBe(1);
    expect(readingTime("## Short")).toBe(1);
  });
});

describe("escapeXml", () => {
  it("escapes the characters XML reserves", () => {
    expect(escapeXml(`Tom & Jerry's "<b>"`)).toBe("Tom &amp; Jerry&apos;s &quot;&lt;b&gt;&quot;");
  });
});

import "@/test/transition-link-mock";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { POSTS } from "@/blog/posts";
import { PostArticle } from "./post-article";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const post = POSTS.find(({ slug }) => slug === "building-a-portfolio-website")!;
const [portuguese] = post.translations!;

const renderPost = async (lang?: string) =>
  render(await PostArticle({ params: Promise.resolve({ slug: post.slug, lang }) }));

describe("PostArticle", () => {
  it("sets the title as the page heading, then the summary, date, reading time and body", async () => {
    const { container } = await renderPost();
    expect(screen.getByRole("link", { name: "All posts" })).toHaveAttribute("href", "/blog");
    expect(screen.getByRole("heading", { level: 1, name: post.title })).toBeInTheDocument();
    expect(screen.getByText(post.summary)).toBeInTheDocument();
    expect(screen.getByText("December 27, 2026")).toHaveAttribute("dateTime", post.date);
    expect(screen.getByText(/^\d+ min read$/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "A little bit about me" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /^The home page/ })).toBeInTheDocument();
    expect(container.querySelector("[lang]:not(a)")).toBeNull();
  });

  it("links to the translation in its own language", async () => {
    await renderPost();
    const link = screen.getByRole("link", { name: "Ler em português" });
    expect(link).toHaveAttribute("href", `/blog/${post.slug}/pt-br`);
    expect(link).toHaveAttribute("hrefLang", "pt-BR");
    expect(link).toHaveAttribute("lang", "pt-BR");
  });

  it("shows the translation in its language, with its date, reading time and a link back to the original", async () => {
    const { container } = await renderPost("pt-br");
    expect(container.firstElementChild).toHaveAttribute("lang", "pt-BR");
    expect(screen.getByRole("link", { name: "Todos os posts" })).toHaveAttribute("href", "/blog");
    expect(screen.getByRole("heading", { level: 1, name: portuguese.title })).toBeInTheDocument();
    expect(screen.getByText(portuguese.summary)).toBeInTheDocument();
    expect(screen.getByText("27 de dezembro de 2026")).toHaveAttribute("dateTime", post.date);
    expect(screen.getByText(/^\d+ min de leitura$/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Um pouco sobre mim" })).toBeInTheDocument();
    const back = screen.getByRole("link", { name: "Read in English" });
    expect(back).toHaveAttribute("href", `/blog/${post.slug}`);
    expect(back).toHaveAttribute("lang", "en");
  });

  it("is not found for a slug that isn't a post, or a language it isn't in", async () => {
    await expect(PostArticle({ params: Promise.resolve({ slug: "no-such-post" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(renderPost("fr")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

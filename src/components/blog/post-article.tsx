import { notFound } from "next/navigation";
import { TransitionLink } from "@/components/transition/transition-link";
import {
  copyFor,
  DEFAULT_LANG,
  editionsOf,
  formatDate,
  getEdition,
  getPost,
  getPostSource,
  readingTime,
} from "@/blog/posts";
import { Figure, type FigureProps } from "@/mdx-components";
import { ReadingProgress } from "./reading-progress";

type Props = {
  params: Promise<{ slug: string; lang?: string }>;
};

/** Reads the slug inside its own Suspense boundary, so the route's shell is shared by every post. */
export async function PostArticle({ params }: Props) {
  const { slug, lang } = await params;
  const post = getPost(slug);
  const edition = getEdition(slug, lang);
  if (!post || !edition) notFound();
  const { default: Body } = await import(`@/blog/posts/${edition.file}.mdx`);
  const copy = copyFor(edition.lang);
  const others = editionsOf(post).filter((other) => other.path !== edition.path);
  const ownLang = edition.lang === DEFAULT_LANG ? undefined : edition.lang;

  return (
    <div lang={ownLang}>
      <TransitionLink
        href="/blog"
        transitionLabel="Blog"
        className="text-lg font-semibold decoration-2 underline-offset-[0.3em] hover:underline"
      >
        {copy.allPosts}
      </TransitionLink>
      <article className="mt-8 @container md:mt-12">
        <header className="pb-10 md:pb-14">
          <h1 className="max-w-[16ch] font-condensed text-[clamp(3rem,8vw,7.5rem)] leading-[0.85] font-extrabold text-balance uppercase">
            {edition.title}
          </h1>
          <p className="mt-8 max-w-[36ch] text-xl leading-snug">{edition.summary}</p>
          <p className="mt-6 text-lg text-lead">
            <time dateTime={edition.date} className="whitespace-nowrap">
              {formatDate(edition.date, copy.locale)}
            </time>
            <span aria-hidden> · </span>
            <span className="whitespace-nowrap">{copy.minRead(readingTime(getPostSource(edition.file)))}</span>
            {others.map((other) => (
              <span key={other.lang} className="whitespace-nowrap">
                <span aria-hidden> · </span>
                <TransitionLink
                  href={other.path}
                  hrefLang={other.lang}
                  lang={other.lang}
                  transitionLabel="Blog"
                  className="text-paper underline decoration-2 underline-offset-[0.3em] hover:text-stock"
                >
                  {copyFor(other.lang).readIn}
                </TransitionLink>
              </span>
            ))}
          </p>
        </header>
        <ReadingProgress />
        <div className="mt-6 max-w-[68ch] md:mt-10 lg:ml-[calc(100%/3)]">
          <Body components={{ Figure: (props: FigureProps) => <Figure {...props} labels={copy.image} /> }} />
        </div>
      </article>
    </div>
  );
}

export function PostArticleFallback() {
  return <div aria-hidden className="h-[80dvh]" />;
}

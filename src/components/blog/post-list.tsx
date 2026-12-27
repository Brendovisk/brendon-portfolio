import { ProofSheet } from "@/components/home/proof-sheet";
import { TransitionLink } from "@/components/transition/transition-link";
import { formatDate, getPostSource, readingTime, type Post } from "@/blog/posts";
import { cn } from "@/lib/cn";

type Props = {
  posts: readonly Post[];
  titleAs?: "h2" | "h3";
  /** 2 staggers the cards; 3 sets them side by side. */
  columns?: 2 | 3;
  className?: string;
};

export function PostList({ posts, titleAs = "h2", columns = 2, className }: Props) {
  if (!posts.length) return <p className={cn("text-xl text-lead", className)}>Nothing here yet.</p>;

  return (
    <ul
      className={cn(
        "grid gap-20",
        columns === 2 ? "md:grid-cols-12 md:gap-x-16 md:gap-y-28" : "md:grid-cols-3 md:gap-x-10",
        className,
      )}
    >
      {posts.map((post, i) => (
        <li
          key={post.slug}
          className={cn(
            columns === 2 && "md:col-span-6",
            columns === 2 && i % 2 === 1 && "md:col-span-5 md:col-start-8 md:mt-32",
          )}
        >
          <PostCard post={post} titleAs={titleAs} />
        </li>
      ))}
    </ul>
  );
}

const slide = "motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out";

function PostCard({ post, titleAs: Title }: { post: Post; titleAs: "h2" | "h3" }) {
  return (
    <TransitionLink
      href={`/blog/${post.slug}`}
      transitionLabel="Blog"
      aria-labelledby={`post-${post.slug}`}
      aria-describedby={`post-${post.slug}-summary`}
      className="group block"
    >
      <ProofSheet>
        <div className="@container flex aspect-[4/3] items-end p-5 md:p-7">
          {/* The ghost ink is generated content with empty alt text, so the title's text stays single. */}
          <Title
            id={`post-${post.slug}`}
            lang={post.lang}
            data-title={post.title}
            className={cn(
              "relative w-full font-condensed text-[16cqw] leading-[0.85] font-extrabold text-balance uppercase",
              "before:absolute before:inset-0 before:translate-x-[0.7cqw] before:-translate-y-[0.45cqw] before:text-paper before:content-[attr(data-title)_/_''] group-hover:before:translate-0",
              slide.replaceAll("motion-safe:", "motion-safe:before:"),
            )}
          >
            <span
              className={cn(
                slide,
                "relative block -translate-x-[0.2cqw] translate-y-[0.15cqw] text-ink group-hover:translate-0",
              )}
            >
              {post.title}
            </span>
          </Title>
        </div>
      </ProofSheet>
      <p className="mt-6 text-base text-stock md:mt-8">
        <time dateTime={post.date}>{formatDate(post.date)}</time> · {readingTime(getPostSource(post.slug))} min read
      </p>
      <p id={`post-${post.slug}-summary`} lang={post.lang} className="mt-1 max-w-[40ch] text-lg leading-snug text-lead">
        {post.summary}
      </p>
    </TransitionLink>
  );
}

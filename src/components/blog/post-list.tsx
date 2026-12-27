import { ProofSheet } from "@/components/home/proof-sheet";
import { TransitionLink } from "@/components/transition/transition-link";
import { dateParts, formatDate, type Post } from "@/blog/posts";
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

function PostCard({ post, titleAs: Title }: { post: Post; titleAs: "h2" | "h3" }) {
  const { day, month, year } = dateParts(post.date);

  return (
    <TransitionLink
      href={`/blog/${post.slug}`}
      transitionLabel="Blog"
      aria-labelledby={`post-${post.slug}`}
      aria-describedby={`post-${post.slug}-summary`}
      className="group block"
    >
      <ProofSheet variant="frame">
        <time
          dateTime={post.date}
          className="@container flex aspect-[4/3] flex-col justify-end p-5 font-condensed leading-[0.8] font-extrabold uppercase group-hover:text-stock motion-safe:transition-colors motion-safe:duration-200 md:p-7"
        >
          <span className="sr-only">{formatDate(post.date)}</span>
          <span aria-hidden className="text-[44cqw] tracking-[-0.02em]">
            {day}
          </span>
          <span aria-hidden className="mt-[3cqw] text-[9cqw]">
            {month} {year}
          </span>
        </time>
      </ProofSheet>
      <Title
        id={`post-${post.slug}`}
        lang={post.lang}
        className="mt-8 text-2xl font-bold text-balance group-hover:text-stock motion-safe:transition-colors motion-safe:duration-200 md:mt-12 md:text-3xl"
      >
        {post.title}
      </Title>
      <p id={`post-${post.slug}-summary`} lang={post.lang} className="mt-1 max-w-[40ch] text-lg leading-snug text-lead">
        {post.summary}
      </p>
    </TransitionLink>
  );
}

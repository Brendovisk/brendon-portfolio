import { PostList } from "@/components/blog/post-list";
import { TransitionLink } from "@/components/transition/transition-link";
import { BLOG_DESCRIPTION, postsByDate } from "@/blog/posts";

export function LatestPosts({ count = 3 }: { count?: number }) {
  const posts = postsByDate().slice(0, count);
  if (!posts.length) return null;

  return (
    <section
      aria-labelledby="blog-title"
      data-climb-ledge
      className="mx-5 border-t-[10px] border-lead pt-8 pb-28 md:mx-10 md:border-t-[14px] md:pt-12 md:pb-40"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2
          id="blog-title"
          className="font-condensed text-[clamp(3rem,8vw,7.5rem)] leading-[0.85] font-extrabold uppercase"
        >
          Blog
        </h2>
        <p className="max-w-[34ch] text-xl leading-snug text-lead">
          {BLOG_DESCRIPTION}{" "}
          <TransitionLink
            href="/blog"
            transitionLabel="Blog"
            className="text-paper underline decoration-2 underline-offset-[0.3em] hover:text-stock"
          >
            All posts
          </TransitionLink>
        </p>
      </div>
      <PostList posts={posts} titleAs="h3" columns={3} className="mt-14 md:mt-20" />
    </section>
  );
}

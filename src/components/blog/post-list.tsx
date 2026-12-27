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
        <div className="relative @container flex aspect-[4/3] items-end overflow-hidden p-5 md:p-7">
          <Gears />
          <Title
            id={`post-${post.slug}`}
            lang={post.lang}
            className="relative w-full font-condensed text-[16cqw] leading-[0.85] font-extrabold text-balance text-ink uppercase"
          >
            {post.title}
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

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * A gear outline centred on the origin, rounded so server and browser print the same: `teeth` trapezoid teeth
 * of `module` size (pitch radius = module × teeth / 2), the first `phase` radians round, and a hub hole.
 */
export function gearPath(teeth: number, module: number, phase = 0) {
  const pitch = (module * teeth) / 2;
  const tip = pitch + 0.8 * module;
  const root = pitch - module;
  const step = (2 * Math.PI) / teeth;
  const point = (r: number, a: number) => `${round(r * Math.cos(a))} ${round(r * Math.sin(a))}`;
  const outline = Array.from({ length: teeth }, (_, i) => {
    const c = phase + i * step;
    return [
      point(root, c - 0.28 * step),
      point(tip, c - 0.16 * step),
      point(tip, c + 0.16 * step),
      point(root, c + 0.28 * step),
    ];
  }).flat();
  const hub = round(pitch * 0.35);
  return `M${outline.join("L")}Z M${hub} 0A${hub} ${hub} 0 1 0 ${-hub} 0A${hub} ${hub} 0 1 0 ${hub} 0Z`;
}

const MODULE = 6;
export const GEARS = { big: 18, small: 11, distance: (MODULE * (18 + 11)) / 2 };

const BIG = gearPath(GEARS.big, MODULE);
// The big gear has a tooth pointing at the small one, so the small one's gap goes there.
const SMALL = gearPath(GEARS.small, MODULE, Math.PI / GEARS.small);

// The big gear turns two teeth on hover and the small one turns back by the teeth ratio (40deg × 18/11), so they stay in mesh.
const turning = "origin-[0_0] motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-in-out";

function Gears() {
  return (
    <svg
      aria-hidden
      data-gears
      viewBox="-128 -60 188 120"
      className="absolute top-0 right-[-10cqw] w-[78cqw] -translate-y-1/2 fill-ink"
    >
      <path data-gear="big" d={BIG} fillRule="evenodd" className={cn(turning, "group-hover:rotate-40")} />
      <g transform={`translate(${-GEARS.distance} 0)`}>
        <path
          data-gear="small"
          d={SMALL}
          fillRule="evenodd"
          className={cn(turning, "group-hover:-rotate-[65.45deg]")}
        />
      </g>
    </svg>
  );
}

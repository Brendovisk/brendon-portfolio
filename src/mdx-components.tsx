import type { MDXComponents } from "mdx/types";
import type { StaticImageData } from "next/image";
import type { ComponentProps, ReactNode } from "react";
import { type ZoomLabels, ZoomableImage } from "@/components/blog/zoomable-image";
import { TransitionLink } from "@/components/transition/transition-link";
import { cn } from "@/lib/cn";

const link = "underline decoration-2 underline-offset-[0.3em] hover:text-stock";
const text = "mt-6 text-xl leading-normal";

function Anchor({ href = "", className, ...props }: ComponentProps<"a">) {
  if (href.startsWith("/")) return <TransitionLink href={href} className={cn(link, className)} {...props} />;
  if (href.startsWith("#") || href.startsWith("mailto:"))
    return <a href={href} className={cn(link, className)} {...props} />;
  return <a href={href} target="_blank" rel="noopener" className={cn(link, className)} {...props} />;
}

export type FigureProps = {
  src: StaticImageData;
  alt: string;
  caption?: ReactNode;
  wide?: boolean;
  labels?: ZoomLabels;
};

// `wide` runs out to the page's left edge in cqw, so it needs the post's article as its container.
export function Figure({ src, alt, caption, wide, labels }: FigureProps) {
  return (
    <figure className={cn("mt-10", wide && "lg:-ml-[calc(100cqw/3)] lg:w-[calc(100cqw/3+100%)]")}>
      <ZoomableImage
        src={src}
        alt={alt}
        sizes={wide ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 768px) 760px, 100vw"}
        className="h-auto w-full border-2 border-metal"
        labels={labels}
      />
      {caption && <figcaption className="mt-3 text-base leading-snug text-lead">{caption}</figcaption>}
    </figure>
  );
}

export const mdxComponents: MDXComponents = {
  Figure,
  h2: ({ className, ...props }) => (
    <h2
      className={cn(
        "mt-16 font-condensed text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[0.9] font-extrabold uppercase md:mt-24",
        className,
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <h3
      className={cn(
        "mt-12 text-[clamp(1.5rem,2.6vw,2.4rem)] leading-[1.08] font-semibold tracking-[-0.01em]",
        className,
      )}
      {...props}
    />
  ),
  p: ({ className, ...props }) => <p className={cn(text, className)} {...props} />,
  a: Anchor,
  ul: ({ className, ...props }) => (
    <ul className={cn(text, "list-disc space-y-2 pl-6 marker:text-lead [li>&]:mt-2", className)} {...props} />
  ),
  ol: ({ className, ...props }) => (
    <ol className={cn(text, "list-decimal space-y-2 pl-6 marker:text-lead [li>&]:mt-2", className)} {...props} />
  ),
  blockquote: ({ className, ...props }) => (
    <blockquote
      className={cn(
        "mt-10 border-l-[10px] border-lead pl-6 text-2xl leading-snug font-semibold tracking-[-0.01em] md:border-l-[14px] md:text-[1.75rem] [&>p]:mt-0 [&>p]:text-[length:inherit] [&>p]:leading-[inherit]",
        className,
      )}
      {...props}
    />
  ),
  hr: ({ className, ...props }) => (
    <hr className={cn("mt-16 border-0 border-t-[6px] border-metal", className)} {...props} />
  ),
  pre: ({ className, ...props }) => (
    <pre
      className={cn("mt-8 overflow-x-auto border-2 border-metal px-5 py-4 text-base leading-relaxed", className)}
      {...props}
    />
  ),
  code: ({ className, ...props }) => (
    <code
      className={cn("font-mono [:not(pre)>&]:bg-metal [:not(pre)>&]:px-1.5 [:not(pre)>&]:text-[0.85em]", className)}
      {...props}
    />
  ),
};

export function useMDXComponents(): MDXComponents {
  return mdxComponents;
}

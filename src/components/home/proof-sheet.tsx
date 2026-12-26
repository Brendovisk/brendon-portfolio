import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const MARKS = [
  "top-0 -left-5 h-px w-3 md:-left-8 md:w-5",
  "-top-5 left-0 h-3 w-px md:-top-8 md:h-5",
  "top-0 -right-5 h-px w-3 md:-right-8 md:w-5",
  "-top-5 right-0 h-3 w-px md:-top-8 md:h-5",
  "bottom-0 -left-5 h-px w-3 md:-left-8 md:w-5",
  "-bottom-5 left-0 h-3 w-px md:-bottom-8 md:h-5",
  "bottom-0 -right-5 h-px w-3 md:-right-8 md:w-5",
  "-bottom-5 right-0 h-3 w-px md:-bottom-8 md:h-5",
];

/** Crop marks just outside the corners of the nearest positioned box. */
export function CropMarks() {
  return MARKS.map((mark) => (
    <span key={mark} data-crop-mark aria-hidden className={cn("pointer-events-none absolute bg-lead", mark)} />
  ));
}

type Props = {
  children: ReactNode;
  /**
   * "sheet": solid red stock with black ink. "frame": a red stock border around
   * a clear centre, for WebGL images that draw on the canvas behind the page.
   */
  variant?: "sheet" | "frame";
  className?: string;
};

/** A pulled proof with crop marks just outside its corners. */
export function ProofSheet({ children, variant = "sheet", className }: Props) {
  return (
    <div
      className={cn(
        "relative",
        variant === "sheet"
          ? "on-stock"
          : "p-2 shadow-[inset_0_0_0_8px_var(--stock)] md:p-3 md:shadow-[inset_0_0_0_12px_var(--stock)]",
        className,
      )}
    >
      <CropMarks />
      {children}
    </div>
  );
}

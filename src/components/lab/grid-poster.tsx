"use client";

import dynamic from "next/dynamic";
import { cn } from "@/lib/cn";

// The root not-found page ships with every route, so the effect loads only when a 404 actually shows.
const GridDistortion = dynamic(() => import("@/lab/effects/grid-distortion"), { ssr: false });

type Props = {
  label: string;
  className?: string;
};

export function GridPoster({ label, className }: Props) {
  return (
    <div className={cn("relative overflow-hidden bg-ink", className)}>
      <GridDistortion label={label} />
    </div>
  );
}

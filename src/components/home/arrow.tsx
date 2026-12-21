import { cn } from "@/lib/cn";

export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="square"
      className={cn("inline-block h-[0.8em] w-[0.8em]", className)}
    >
      <path d="M3 12h17M13 5l7 7-7 7" />
    </svg>
  );
}

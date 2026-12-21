"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Props = {
  text: string;
  label: string;
  /** What is copied, appended to the accessible name so repeated buttons stay distinct. */
  subject?: string;
  className?: string;
};

type Status = "idle" | "copied" | "failed";

export function CopyButton({ text, label, subject, className }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 1800);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={subject ? `${label} for ${subject}` : undefined}
      className={cn(
        "cursor-pointer font-semibold decoration-2 underline-offset-[0.3em] hover:underline",
        status === "failed" && "text-stock",
        className,
      )}
    >
      {status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : label}
      <span role="status" className="sr-only">
        {status === "copied" ? `${label}: copied` : status === "failed" ? `${label}: copy failed` : ""}
      </span>
    </button>
  );
}

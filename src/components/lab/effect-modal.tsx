"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { MOTION_OK } from "@/lib/media";

type Props = {
  labelledBy: string;
  children: ReactNode;
};

/** The intercepted /lab/[slug] route: the effect opens over the gallery and closing goes back to it. */
export function EffectModal({ labelledBy, children }: Props) {
  const router = useRouter();
  const lenis = useLenis();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const leaving = useRef(false);

  // Next keeps a visited route mounted but hidden, so an overlay left with the browser's back button
  // would stay open as a modal and make the page under it inert. Close it on the way out without
  // navigating back a second time.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    leaving.current = false;
    if (!dialog.open) dialog.showModal();
    return () => {
      leaving.current = true;
      dialog.close();
    };
  }, []);

  // The page behind keeps its scroll position while the overlay is open.
  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(panelRef.current, { yPercent: 4, autoAlpha: 0, duration: 0.6, ease: "expo.out" });
      });
      return () => mm.revert();
    },
    { scope: dialogRef },
  );

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onClose={(e) => {
        // The close event is async: one queued by an unmount can land after a remount (StrictMode,
        // a hidden route shown again) has reopened the dialog. Only a dialog that stayed closed goes back.
        if (leaving.current || e.currentTarget.open) return;
        router.back();
      }}
      data-lenis-prevent
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-ink text-paper backdrop:bg-ink"
    >
      <div ref={panelRef} className="px-5 pt-5 pb-16 md:px-10 md:pt-8 md:pb-24">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={close}
            className="cursor-pointer text-base font-semibold decoration-2 underline-offset-[0.3em] hover:underline md:text-lg"
          >
            Close
          </button>
        </div>
        <div className="mt-6 md:mt-10">{children}</div>
      </div>
    </dialog>
  );
}

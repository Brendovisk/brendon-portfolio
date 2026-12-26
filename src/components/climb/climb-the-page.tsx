"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FINE_POINTER, REDUCED_MOTION } from "@/lib/media";
import { useMediaQuery } from "@/lib/use-media-query";

const loadStage = () => import("./climb-stage");
const ClimbStage = lazy(loadStage);

// Asking starts loading the game and the climber, so they're ready by the time the visitor says yes.
export function ClimbThePage() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  const finePointer = useMediaQuery(FINE_POINTER);
  if (!finePointer || reducedMotion) return null;

  const ask = () => {
    dialogRef.current?.showModal();
    void loadStage();
    void import("./climber-3d").then(({ preloadClimber }) => preloadClimber());
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={ask}
        className="text-paper underline decoration-1 underline-offset-2 hover:text-stock"
      >
        Climb
      </button>

      {createPortal(
        <>
          <dialog
            ref={dialogRef}
            aria-labelledby="climb-title"
            data-climb-ignore
            className="m-auto max-w-md bg-ink p-8 text-paper backdrop:bg-ink/80"
          >
            <h2 id="climb-title" className="font-condensed text-5xl leading-[0.9] font-extrabold uppercase">
              Climb the page?
            </h2>
            <p className="mt-4 text-base leading-snug text-lead">
              A cauldron, a sledgehammer and this page to climb. A nod to <cite>Getting Over It</cite>, a game I love.
            </p>
            <p className="mt-3 text-sm text-lead">Mouse swings. R restarts. Esc lets go.</p>
            <form method="dialog" className="mt-8 flex gap-4">
              <button
                type="submit"
                onClick={() => setPlaying(true)}
                className="bg-stock px-4 py-3 text-base font-semibold text-ink hover:bg-paper"
              >
                Start climbing
              </button>
              <button type="submit" className="px-4 py-3 text-base underline decoration-2 hover:text-stock">
                Not now
              </button>
            </form>
          </dialog>
          {playing && (
            <Suspense fallback={null}>
              <ClimbStage onQuit={() => setPlaying(false)} />
            </Suspense>
          )}
        </>,
        document.body,
      )}
    </>
  );
}

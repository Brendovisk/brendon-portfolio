"use client";

import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useLenis } from "lenis/react";
import { cn } from "@/lib/cn";
import { gsap } from "@/lib/gsap";
import { REDUCED_MOTION } from "@/lib/media";
import {
  type Box,
  cameraTarget,
  climbed,
  entrance,
  type Entrance,
  formatTime,
  restingSpot,
  startColumns,
  summit,
  type Vec,
} from "./climb-math";
import { createClimb, SETTINGS, STEP_MS, type Climb } from "./climb-physics";
import { findRoute, movesFor, planHolds, type Route } from "./climb-route";
import type { ClimberPose, Hold } from "./climber-3d";
import { readTerrain } from "./terrain";

const Climber3D = lazy(() => import("./climber-3d"));

const { potRadius, reach, reachMin, cameraHeight, cameraFollow, sensitivity } = SETTINGS;
const SCROLL_KEYS = new Set([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);
const MAX_STEPS = 8;
// Long enough for the physics piles to land again after the page narrows.
const SETTLE_MS = 1200;
const SLOW_MS = 1500;
const SETTLE_MAX_MS = 5000;

// The climb starts in the footer's stack pile.
const startArea = () => document.querySelector("footer ul[aria-label='Stack']")?.parentElement;

// The climb ends by hitting the hero's name with the hammer: the box the big letters stand in, from below.
const goalArea = () => document.querySelector("section[aria-labelledby='hero-name'] > div");

function goalLine(terrain: Box[], r: number): number {
  const area = goalArea();
  return area ? area.getBoundingClientRect().bottom + window.scrollY : summit(terrain, r * 2);
}

// A spot in the pile can be boxed in under fallen letters, so the start is one `escapes` says it can climb out of.
function startSpot(terrain: Box[], r: number, width: number, height: number, escapes: (spot: Vec) => Route): Vec {
  const area = startArea();
  if (!area) {
    return restingSpot(terrain, startColumns(0, width, r), r, height, r * 4) ?? { x: width / 2, y: height - r - 1 };
  }
  const rect = area.getBoundingClientRect();
  const style = getComputedStyle(area);
  const left = rect.left + window.scrollX + (parseFloat(style.borderLeftWidth) || 0);
  const right = rect.right + window.scrollX - (parseFloat(style.borderRightWidth) || 0);
  const top = rect.top + window.scrollY;
  const floor = rect.bottom + window.scrollY - (parseFloat(style.borderBottomWidth) || 0);
  let best: { spot: Vec; highest: number } | null = null;
  for (const x of startColumns(left, right, r, r * 2)) {
    const spot = restingSpot(terrain, [x], r, floor);
    if (!spot || spot.y <= top) continue;
    const route = escapes(spot);
    if (route.finishable) return spot;
    if (!best || route.highest.y < best.highest) best = { spot, highest: route.highest.y };
  }
  return best?.spot ?? { x: (left + right) / 2, y: top + r + 1 };
}

function drawAim(ctx: CanvasRenderingContext2D, pot: Vec, aim: Vec) {
  ctx.save();
  ctx.strokeStyle = "rgba(236, 235, 231, 0.7)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pot.x + aim.x, pot.y + aim.y, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

type Props = { onQuit: () => void };

/** Catches the 3D climber failing to start (no WebGL, a model that won't load), so the page survives it. */
class Fallible extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function ClimbStage({ onQuit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const climberPose = useRef<ClimberPose>(null);
  const render3d = useRef<(() => void) | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const onRender3d = useCallback((render: (() => void) | null) => {
    render3d.current = render;
    setLoaded(!!render);
  }, []);
  const heightRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const lenis = useLenis();
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState<string | null>(null);
  const [settled, setSettled] = useState(false);
  const [playing, setPlaying] = useState(false);
  // There's no climber to draw until the 3D one has loaded.
  const ready = settled && loaded;
  // Most of the time the climber is ready at once; only a slow wait is worth a word on screen.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    gsap.ticker.sleep();
    return () => gsap.ticker.wake();
  }, [ready]);

  // Declared after the freeze, so on quit the site wakes up before it's told the page widened again.
  useEffect(() => {
    const root = document.documentElement;
    const overflow = root.style.overflow;
    lenis?.lock();
    root.style.overflow = "hidden";
    // Hiding the scrollbar widens the page, and the piles, ScrollTrigger and WebGL re-measure only on resize.
    window.dispatchEvent(new Event("resize"));
    // The footer's letters only drop into their pile once it's seen, and the climb starts on that pile.
    window.scrollTo(0, root.scrollHeight);
    // The pile's letters take a moment to land; read the page once they've stopped moving.
    const began = performance.now();
    let pose = "";
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - began;
      if (elapsed < SETTLE_MS) return;
      const next = [...(startArea()?.querySelectorAll<HTMLElement>("[data-body]") ?? [])]
        .map((el) => el.style.transform)
        .join();
      if (next === pose || elapsed >= SETTLE_MAX_MS) {
        window.clearInterval(timer);
        setSettled(true);
      }
      pose = next;
    }, 250);
    return () => {
      window.clearInterval(timer);
      root.style.overflow = overflow;
      window.dispatchEvent(new Event("resize"));
      lenis?.unlock();
    };
  }, [lenis]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !ready) return;
    const root = document.documentElement;

    let climb: Climb | null = null;
    let terrain: Box[] = [];
    let start: Vec = { x: 0, y: 0 };
    let goal = 0;
    let holds: Hold[] = [];
    let aim: Vec = { x: 60, y: -60 };
    let camera = window.scrollY;
    let frame = 0;
    let last = 0;
    let carry = 0;
    let startedAt = 0;
    let finished = false;
    let entering: { at: number; from: Vec } | null = null;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const build = () => {
      climb?.dispose();
      const width = document.body.clientWidth;
      const height = root.scrollHeight;
      // Anything thrown off the page (a flung letter) can't be reached, so it can't be the summit either.
      terrain = readTerrain().filter((box) => box.bottom > 0 && box.top < height);
      goal = goalLine(terrain, potRadius);
      const moves = movesFor(SETTINGS);
      const escapes = (spot: Vec) => findRoute(terrain, spot, spot.y - reach * 2, width, height, moves);
      start = startSpot(terrain, potRadius, width, height, escapes);
      // Planned with less than the climber can do, so every hold is a comfortable move from the last.
      holds = planHolds(terrain, start, goal, width, height, {
        ...moves,
        rise: reach * 0.65,
        across: reach * 0.8,
      }).holds.map((hold) => ({ ...hold, variety: Math.random() }));
      climb = createClimb([...terrain, ...holds], start, width, height);
      aim = climb.setAim({ x: 60, y: -60 });
      climb.reset(start);
      camera = cameraTarget(start.y, window.innerHeight, height, cameraHeight);
      window.scrollTo(0, camera);
      startedAt = performance.now();
      entering = window.matchMedia(REDUCED_MOTION).matches
        ? null
        : { at: startedAt, from: { x: width / 2, y: camera - potRadius * 2 } };
      finished = false;
      setWon(null);
      setPlaying(!entering);
    };

    const draw = (way?: Entrance) => {
      if (!climb) return;
      const scroll = window.scrollY;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const at = way?.pot ?? climb.pot.position;
      const pot = { x: at.x, y: at.y - scroll };
      const head = {
        x: pot.x + climb.head.position.x - climb.pot.position.x,
        y: pot.y + climb.head.position.y - climb.pot.position.y,
      };
      const shown = holds
        .filter((hold) => hold.bottom > scroll && hold.top < scroll + window.innerHeight)
        .map((hold) => ({ ...hold, top: hold.top - scroll, bottom: hold.bottom - scroll }));
      climberPose.current = {
        pot,
        hammer: head,
        potRadius: climb.potRadius,
        headRadius: climb.headRadius,
        // With the head out at full reach, the handle's butt sits at the least reach, not back at the pot.
        handle: Math.max(reachMin, reach) - reachMin,
        holds: shown,
        entrance: way && { tilt: way.tilt, squash: way.squash, sink: way.sink },
      };
      render3d.current?.();
      if (!way) drawAim(ctx, pot, climb.aim);
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!climb) return;
      if (entering) {
        const way = entrance(now - entering.at, entering.from, start, potRadius * 3);
        if (!way.done) return draw(way);
        entering = null;
        setPlaying(true);
        startedAt = now;
        last = now;
        carry = 0;
      }
      const dt = last ? now - last : STEP_MS;
      last = now;
      carry = Math.min(carry + dt, STEP_MS * MAX_STEPS);
      while (carry >= STEP_MS) {
        climb.setAim(aim);
        climb.step();
        carry -= STEP_MS;
      }

      const y = climb.pot.position.y;
      const target = cameraTarget(y, window.innerHeight, root.scrollHeight, cameraHeight);
      camera += (target - camera) * cameraFollow;
      if (Math.abs(window.scrollY - camera) >= 0.5) window.scrollTo(0, Math.round(camera));

      // The climb is won by touching the goal line, with the pot or the hammer; height follows the pot.
      const reached = Math.min(y - climb.potRadius, climb.head.position.y - climb.headRadius);
      if (!finished && reached <= goal + 2) {
        finished = true;
        setWon(formatTime(now - startedAt));
      }
      const progress = finished ? 1 : climbed(start.y, goal + climb.potRadius, y);
      if (heightRef.current) heightRef.current.textContent = `${Math.round(progress * 100)}%`;
      if (!finished && timeRef.current) timeRef.current.textContent = formatTime(now - startedAt);
      draw();
    };

    const onMove = (event: MouseEvent) => {
      if (!climb || entering || document.pointerLockElement !== canvas) return;
      aim = climb.setAim({ x: aim.x + event.movementX * sensitivity, y: aim.y + event.movementY * sensitivity });
    };
    const onKey = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) event.preventDefault();
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (event.key.toLowerCase() === "r") build();
    };
    const onWheel = (event: WheelEvent) => event.preventDefault();
    const onLock = () => setLocked(document.pointerLockElement === canvas);

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("pointerlockchange", onLock);
    build();
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("pointerlockchange", onLock);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      climb?.dispose();
    };
  }, [ready]);

  const grab = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || document.pointerLockElement === canvas) return;
    canvas.requestPointerLock?.()?.catch?.(() => {});
  }, []);

  return (
    <div data-climb-ignore className="fixed inset-0 z-50 select-none">
      <Fallible onError={() => setFailed(true)}>
        <Suspense fallback={null}>
          <Climber3D pose={climberPose} onRender={onRender3d} />
        </Suspense>
      </Fallible>
      <canvas
        ref={canvasRef}
        onClick={grab}
        role="img"
        aria-label="Climb the page: the climber, with the page as terrain"
        className={cn("absolute inset-0 h-full w-full", locked && "cursor-none")}
      />

      {!ready && (
        <p
          role="status"
          className={cn(
            "absolute bottom-12 left-1/2 -translate-x-1/2 font-mono text-sm text-paper",
            !failed && !slow && "sr-only",
          )}
        >
          {failed ? "The climber can’t be drawn in this browser." : "Getting the climber ready…"}
        </p>
      )}

      {won && (
        <div
          role="status"
          // An ink outline, painted under the fill, keeps it legible over whatever the page has there.
          className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-condensed text-[clamp(3rem,8vw,7rem)] leading-[0.9] font-extrabold text-stock uppercase [paint-order:stroke_fill] [-webkit-text-stroke:0.16em_var(--ink)]"
        >
          Top of the page
          <span className="mt-3 block font-sans text-2xl font-semibold text-paper normal-case [-webkit-text-stroke:6px_var(--ink)]">
            in {won}
          </span>
        </div>
      )}

      <div
        role="group"
        aria-label="Climb the page"
        className="absolute top-4 right-4 flex flex-wrap items-center gap-x-5 gap-y-2 bg-ink/85 px-4 py-3 font-mono text-sm text-paper md:top-6 md:right-6"
      >
        {playing && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-0">
            <span>
              Height <span ref={heightRef}>0%</span>
            </span>
            <span>
              Time <span ref={timeRef}>0:00</span>
            </span>
            {!locked && (
              <button type="button" onClick={grab} className="bg-stock px-2 py-1 font-semibold text-ink hover:bg-paper">
                Grab the hammer
              </button>
            )}
          </div>
        )}
        <button type="button" onClick={onQuit} className="underline hover:text-stock">
          Quit
        </button>
      </div>
    </div>
  );
}

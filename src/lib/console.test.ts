import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gravityFactor, registerPile, setGravityFactor } from "@/components/motion/physics-controls";
import { EMAIL, mailto, site } from "@/content/site";
import { portraitPreview, setPortraitPreview } from "@/lib/portrait-preview";
import { media } from "@/test/media";
import { createConsoleApi, installConsole } from "./console";

let log: ReturnType<typeof vi.spyOn>;
const lastLine = () => String(log.mock.lastCall?.[0]);

beforeEach(() => {
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  log.mockRestore();
  setGravityFactor(1);
  setPortraitPreview(null);
  delete window.brendon;
});

describe("installConsole", () => {
  it("greets once and puts the API on the window", () => {
    installConsole();
    installConsole();
    expect(log).toHaveBeenCalledTimes(1);
    expect(lastLine()).toContain("brendon.help()");
    expect(lastLine()).toContain(site.source);
    expect(window.brendon).toBeDefined();
  });
});

describe("console API", () => {
  it("lists every command in help", () => {
    createConsoleApi().help();
    for (const command of ["gravity", "shake", "portrait", "email", "resume", "source"]) {
      expect(lastLine()).toContain(`brendon.${command}(`);
    }
  });

  it("turns gravity up, off and back, and ignores what isn't a number", () => {
    const api = createConsoleApi();
    api.gravity(-1);
    expect(gravityFactor()).toBe(-1);
    expect(lastLine()).toContain("Up is the new down.");
    api.gravity(0);
    expect(gravityFactor()).toBe(0);
    api.gravity(Number.NaN);
    expect(gravityFactor()).toBe(0);
    api.gravity();
    expect(gravityFactor()).toBe(1);
  });

  it("shakes the live piles, or says there are none", () => {
    const api = createConsoleApi();
    api.shake();
    expect(lastLine()).toContain("Nothing to shake");

    const kick = vi.fn();
    const remove = registerPile({ kick });
    api.shake();
    expect(kick).toHaveBeenCalledOnce();
    remove();
  });

  it("leaves gravity and the piles alone under reduced motion", () => {
    media.reducedMotion = true;
    const kick = vi.fn();
    const remove = registerPile({ kick });
    const api = createConsoleApi();
    api.gravity(-1);
    api.shake();
    expect(gravityFactor()).toBe(1);
    expect(kick).not.toHaveBeenCalled();
    expect(lastLine()).toContain("Motion is reduced");
    remove();
  });

  it("lists the portraits, previews one, and turns down one it doesn't know", () => {
    const api = createConsoleApi();
    api.portrait("valentines");
    expect(lastLine()).toContain('"default", "new-year"');
    api.portrait("christmas");
    expect(portraitPreview()).toBe("christmas");
    expect(lastLine()).toContain("Christmas edition");
    api.portrait("valentines");
    expect(portraitPreview()).toBe("christmas");
    expect(lastLine()).toContain('No "valentines" portrait');
    api.portrait("default");
    expect(lastLine()).toContain("everyday portrait");
  });

  it("lists every portrait with its days in calendar order, marking today's", () => {
    vi.useFakeTimers({ now: new Date(2026, 9, 28), toFake: ["Date"] });
    createConsoleApi().portrait();
    vi.useRealTimers();
    const lines = lastLine().split("\n");
    expect(lines.map((line) => line.match(/"([\w-]+)"/)?.[1])).toEqual([
      "birthday",
      "may-the-4th",
      "festa-junina",
      "programmers-day",
      "halloween",
      "christmas",
      "new-year",
      "default",
      "halloween",
    ]);
    expect(lines[0]).toContain("Mar 9");
    expect(lines[0]).not.toContain("–");
    expect(lines[3]).toContain("Sep 13");
    expect(lines[4]).toContain("Oct 25 – Oct 31  ← today");
    expect(lines[6]).toContain("Dec 31 – Jan 2");
    expect(lines[7]).toContain("every other day");
    expect(lines.filter((line) => line.includes("today"))).toHaveLength(1);
  });

  it("opens the email, the resume and the source", () => {
    const open = vi.fn();
    const api = createConsoleApi(open);
    api.email();
    expect(lastLine()).toContain(EMAIL);
    api.resume();
    api.source();
    expect(open.mock.calls).toEqual([
      [mailto, false],
      [site.resume, true],
      [site.source, true],
    ]);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gravityFactor, registerPile, setGravityFactor } from "@/components/motion/physics-controls";
import { EMAIL, mailto, site } from "@/content/site";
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
    for (const command of ["gravity", "shake", "hire", "resume", "source"]) {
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

  it("opens the email, the resume and the source", () => {
    const open = vi.fn();
    const api = createConsoleApi(open);
    api.hire();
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

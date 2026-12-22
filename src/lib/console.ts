import { setGravityFactor, shakePiles } from "@/components/motion/physics-controls";
import { EMAIL, mailto, site } from "@/content/site";
import { matches, REDUCED_MOTION } from "@/lib/media";

// Devtools render the console outside the page, so its web fonts aren't there: name condensed system faces.
const BANNER =
  "font: 900 56px/1 Impact, 'Arial Narrow Bold', 'Helvetica Neue', sans-serif; letter-spacing: -1px; color: #141210; background: #e8412e; padding: 10px 16px 6px";
const TEXT = "font: 13px/1.6 ui-sans-serif, system-ui, sans-serif";
const MUTED = "font: 13px/1.6 ui-sans-serif, system-ui, sans-serif; color: #8b877f";
const CODE = "font: 12px/1.6 ui-monospace, Menlo, monospace; color: #e8412e";

const STILL = "Motion is reduced on this device, so the type stays put.";

const COMMANDS = [
  ["brendon.gravity(-1)", "type falls up (0 floats it, 1 puts it back)"],
  ["brendon.shake()", "throws every pile on the page into the air"],
  ["brendon.hire()", "starts an email to me"],
  ["brendon.resume()", "opens my resume"],
  ["brendon.source()", "opens the code for this site"],
] as const;

type Open = (url: string, newTab: boolean) => void;

const openUrl: Open = (url, newTab) => {
  if (newTab) window.open(url, "_blank", "noopener");
  else window.location.href = url;
};

function say(message: string) {
  console.log(`%c${message}`, TEXT);
}

export function greet() {
  console.log(
    `%cBRENDON FRANCO%c\n\nHey, curious one. This site is set by hand in Next.js, GSAP, Matter.js and raw WebGL.\n%cThe source is open: ${site.source}\nHiring? ${EMAIL}\n\n%cType %cbrendon.help()%c for a few toys.`,
    BANNER,
    "",
    TEXT,
    MUTED,
    CODE,
    MUTED,
  );
}

export function createConsoleApi(open: Open = openUrl) {
  return {
    help() {
      const width = Math.max(...COMMANDS.map(([command]) => command.length)) + 3;
      console.log(
        COMMANDS.map(([command, what]) => `%c${command.padEnd(width)}%c${what}`).join("\n"),
        ...COMMANDS.flatMap(() => [CODE, TEXT]),
      );
    },
    gravity(value = 1) {
      if (matches(REDUCED_MOTION)) return say(STILL);
      if (!Number.isFinite(value)) return say("Gravity takes a number: -1 pulls up, 0 floats, 1 is normal.");
      const g = setGravityFactor(value);
      say(
        g < 0
          ? "Up is the new down."
          : g === 0
            ? "Zero g. Grab a letter and let it drift."
            : g === 1
              ? "Gravity is back to normal."
              : `Gravity × ${g}.`,
      );
    },
    shake() {
      if (matches(REDUCED_MOTION)) return say(STILL);
      const count = shakePiles();
      say(count ? "Whoosh." : "Nothing to shake on this page. The home page has plenty.");
    },
    hire() {
      say(`Opening an email to ${EMAIL}. Talk soon.`);
      open(mailto, false);
    },
    resume() {
      say("Opening my resume.");
      open(site.resume, true);
    },
    source() {
      say("Opening the code for this site.");
      open(site.source, true);
    },
  };
}

export type ConsoleApi = ReturnType<typeof createConsoleApi>;

declare global {
  interface Window {
    brendon?: ConsoleApi;
  }
}

/** Greets whoever opens the console and puts `brendon` on the window. Runs once per page load. */
export function installConsole() {
  if (window.brendon) return;
  window.brendon = createConsoleApi();
  greet();
}

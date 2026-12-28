import { setGravityFactor, shakePiles } from "@/components/motion/physics-controls";
import { DEFAULT_PORTRAIT, PORTRAITS, portraitFor, SEASONS } from "@/content/portraits";
import { EMAIL, mailto, site } from "@/content/site";
import { matches, REDUCED_MOTION } from "@/lib/media";
import { setPortraitPreview } from "@/lib/portrait-preview";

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
  ["brendon.portrait()", "lists my seasonal portraits"],
  ["brendon.email()", "starts an email to me"],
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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = ([month, date]: readonly [number, number]) => `${MONTHS[month - 1]} ${date}`;

/** Every portrait with the days it shows this year, in calendar order, the everyday one last. */
function portraitCalendar(today: Date) {
  const live = portraitFor(today).id;
  const seasons = SEASONS.map((season) => ({ id: season.id, range: season.dates(today.getFullYear()) }))
    .sort((a, b) => a.range[0][0] * 100 + a.range[0][1] - (b.range[0][0] * 100 + b.range[0][1]))
    .map(({ id, range: [from, to] }) => ({
      id,
      when: from[0] === to[0] && from[1] === to[1] ? day(from) : `${day(from)} – ${day(to)}`,
    }));
  return [...seasons, { id: DEFAULT_PORTRAIT.id, when: "every other day" }].map((row) => ({
    ...row,
    live: row.id === live,
  }));
}

export function greet() {
  console.log(
    `%cBRENDON FRANCO%c\n\nHey, curious one. This site is set by hand in Next.js, GSAP, Matter.js and raw WebGL.\n%cThe source is open: ${site.source}\nSay hi: ${EMAIL}\n\n%cType %cbrendon.help()%c for a few toys.`,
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
    portrait(id?: string) {
      if (id === undefined) {
        const rows = portraitCalendar(new Date());
        const width = Math.max(...rows.map((row) => row.id.length)) + 5;
        console.log(
          [
            ...rows.map((row) => `%c${`"${row.id}"`.padEnd(width)}%c${row.when}${row.live ? "  ← today" : ""}`),
            '%cTry brendon.portrait("halloween").',
          ].join("\n"),
          ...rows.flatMap(() => [CODE, TEXT]),
          MUTED,
        );
        return;
      }
      const portrait = PORTRAITS.find((p) => p.id === id);
      if (!portrait) {
        const names = PORTRAITS.map((p) => `"${p.id}"`).join(", ");
        return say(`No "${id}" portrait. Try one of ${names}.`);
      }
      setPortraitPreview(id);
      say(
        portrait.edition
          ? `${portrait.edition}, coming up. It's beside the About statement on the home page.`
          : "Back to the everyday portrait.",
      );
    },
    email() {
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

import { describe, expect, it } from "vitest";
import { DEFAULT_PORTRAIT, inRange, portraitFor, programmersDay, SEASONS } from "./portraits";

const on = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12);
const id = (date: Date) => portraitFor(date).id;

describe("inRange", () => {
  const december = [
    [12, 1],
    [12, 30],
  ] as const;
  const newYear = [
    [12, 31],
    [1, 2],
  ] as const;

  it("includes both ends and nothing around them", () => {
    expect(inRange(on(2026, 12, 1), december)).toBe(true);
    expect(inRange(on(2026, 12, 30), december)).toBe(true);
    expect(inRange(on(2026, 11, 30), december)).toBe(false);
    expect(inRange(on(2026, 12, 31), december)).toBe(false);
  });

  it("wraps a range across the new year", () => {
    expect(inRange(on(2026, 12, 31), newYear)).toBe(true);
    expect(inRange(on(2027, 1, 2), newYear)).toBe(true);
    expect(inRange(on(2027, 1, 3), newYear)).toBe(false);
  });

  it("goes by the local date, not UTC", () => {
    expect(inRange(new Date(2026, 11, 1, 0, 5), december)).toBe(true);
  });
});

describe("Programmer's Day", () => {
  it("puts Programmer's Day on the 256th day, a day earlier in leap years", () => {
    expect(programmersDay(2026)).toEqual([9, 13]);
    expect(programmersDay(2028)).toEqual([9, 12]);
  });
});

describe("portraitFor", () => {
  it("follows the calendar through the year", () => {
    expect(id(on(2027, 1, 1))).toBe("new-year");
    expect(id(on(2026, 3, 9))).toBe("birthday");
    expect(id(on(2026, 3, 10))).toBe("default");
    expect(id(on(2026, 4, 5))).toBe("default");
    expect(id(on(2026, 5, 4))).toBe("may-the-4th");
    expect(id(on(2026, 6, 24))).toBe("festa-junina");
    expect(id(on(2026, 9, 13))).toBe("programmers-day");
    expect(id(on(2028, 9, 12))).toBe("programmers-day");
    expect(id(on(2026, 10, 31))).toBe("halloween");
    expect(id(on(2026, 12, 24))).toBe("christmas");
    expect(id(on(2026, 12, 31))).toBe("new-year");
    expect(id(on(2026, 7, 10))).toBe("default");
  });

  it("tags every season with its edition", () => {
    for (const season of SEASONS) expect(season.edition).toMatch(/edition$/);
  });

  it("previews any portrait on any day, the everyday one included", () => {
    expect(portraitFor(on(2026, 7, 10), "christmas").id).toBe("christmas");
    expect(portraitFor(on(2026, 12, 24), "default")).toBe(DEFAULT_PORTRAIT);
  });

  it("ignores a preview it doesn't know", () => {
    expect(portraitFor(on(2026, 7, 10), "valentines")).toBe(DEFAULT_PORTRAIT);
  });
});

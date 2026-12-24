import type { StaticImageData } from "next/image";
import birthday from "@/assets/portraits/birthday.png";
import caipira from "@/assets/portraits/caipira.png";
import christmas from "@/assets/portraits/christmas.png";
import standard from "@/assets/portraits/default.png";
import developer from "@/assets/portraits/developer.png";
import halloween from "@/assets/portraits/halloween.png";
import newYear from "@/assets/portraits/new-year.png";
import starWars from "@/assets/portraits/star-wars.png";

type MonthDay = readonly [month: number, day: number];
type Range = readonly [from: MonthDay, to: MonthDay];

export type Portrait = {
  id: string;
  image: StaticImageData;
  edition?: string;
};

export type Season = Portrait & { dates: (year: number) => Range };

export const DEFAULT_PORTRAIT: Portrait = { id: "default", image: standard };

const monthDay = (date: Date): MonthDay => [date.getMonth() + 1, date.getDate()];

/** Programmer's Day: the 256th day of the year. */
export const programmersDay = (year: number): MonthDay => monthDay(new Date(year, 0, 256));

const fixed = (from: MonthDay, to: MonthDay) => (): Range => [from, to];

export const SEASONS: readonly Season[] = [
  { id: "new-year", image: newYear, edition: "New Year edition", dates: fixed([12, 31], [1, 2]) },
  { id: "may-the-4th", image: starWars, edition: "May the 4th edition", dates: fixed([5, 4], [5, 4]) },
  { id: "festa-junina", image: caipira, edition: "Festa Junina edition", dates: fixed([6, 1], [6, 30]) },
  {
    id: "programmers-day",
    image: developer,
    edition: "Programmer's Day edition",
    dates: (year) => [programmersDay(year), programmersDay(year)],
  },
  { id: "halloween", image: halloween, edition: "Halloween edition", dates: fixed([10, 25], [10, 31]) },
  { id: "christmas", image: christmas, edition: "Christmas edition", dates: fixed([12, 1], [12, 30]) },
  { id: "birthday", image: birthday, edition: "Birthday edition", dates: fixed([3, 9], [3, 9]) },
];

export const PORTRAITS: readonly Portrait[] = [DEFAULT_PORTRAIT, ...SEASONS];

const key = ([month, day]: MonthDay) => month * 100 + day;

/** A range may wrap the new year, e.g. Dec 31 to Jan 2. */
export function inRange(date: Date, [from, to]: Range): boolean {
  const today = key(monthDay(date));
  return key(from) <= key(to) ? today >= key(from) && today <= key(to) : today >= key(from) || today <= key(to);
}

export function portraitFor(date: Date, preview?: string | null): Portrait {
  const previewed = PORTRAITS.find((portrait) => portrait.id === preview);
  const season = SEASONS.find((season) => inRange(date, season.dates(date.getFullYear())));
  return previewed ?? season ?? DEFAULT_PORTRAIT;
}

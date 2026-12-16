/**
 * Ramonian Calendar core: pure functions, no I/O.
 *
 * Layout of a year: months 1-6 (180 days), Summerfest (2 or 3 days), months 7-12 (180 days), Winterfest (3 days).
 * Leap years (3-day Summerfest): every fourth year, except centuries (100, 200, 300, ...) unless
 * divisible by 400 (0, 400, 800, ...).
 *
 * The calendar is self-contained. Year 0 begins on a fixed epoch day (Gregorian Dec 22, 1979) and every
 * later year starts right after the previous one ends. Gregorian dates only matter for converting to and
 * from it. Ramonian and Gregorian leap rules differ (Year 100 is not leap, though 2080 is), so year starts
 * drift against Dec 22 in some stretches (for example Years 101-120 start on Dec 21).
 */

/** Gregorian date on which Ramonian Year 0 begins (Mone 1, Year 0). */
const EPOCH = { year: 1979, month: 12, day: 22 };

export const MONTHS = 12;
export const DAYS_PER_MONTH = 30;
export const DAYS_PER_WEEK = 6;
export const WEEKS_PER_MONTH = 5;
const HALF_YEAR_MONTHS_DAYS = 6 * DAYS_PER_MONTH;
const WINTERFEST_DAYS = 3;

export interface GregorianDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export type RamonianDate =
  | { kind: 'month'; year: number; month: number; day: number }
  | { kind: 'summerfest'; year: number; day: number }
  | { kind: 'winterfest'; year: number; day: number };

export function isGregorianLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function isRamonianLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function summerfestLength(year: number): number {
  return isRamonianLeap(year) ? 3 : 2;
}

export function yearLength(year: number): number {
  return 360 + summerfestLength(year) + WINTERFEST_DAYS;
}


// Days since 1970-01-01 for a proleptic Gregorian date (Howard Hinnant's algorithm).
function daysFromCivil(y: number, m: number, d: number): number {
  y -= m <= 2 ? 1 : 0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

const EPOCH_DAY = daysFromCivil(EPOCH.year, EPOCH.month, EPOCH.day);

/** Number of leap years in [0, year), negative for years before 0. */
function leapYearsBefore(year: number): number {
  const multiples = (m: number) => Math.floor((year + m - 1) / m);
  return multiples(4) - multiples(100) + multiples(400);
}

/** Day number (days since 1970-01-01) on which Ramonian `year` begins. */
function yearStartDay(year: number): number {
  return EPOCH_DAY + 365 * year + leapYearsBefore(year);
}

function civilFromDays(z: number): GregorianDate {
  z += 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: y + (month <= 2 ? 1 : 0), month, day };
}

export function isValidGregorian({ year, month, day }: GregorianDate): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1) return false;
  const lengths = [31, isGregorianLeap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= lengths[month - 1];
}

/** 0-based position of a Ramonian date within its year. */
function indexInYear(date: RamonianDate): number {
  switch (date.kind) {
    case 'month':
      return (date.month - 1) * DAYS_PER_MONTH + (date.day - 1) + (date.month > 6 ? summerfestLength(date.year) : 0);
    case 'summerfest':
      return HALF_YEAR_MONTHS_DAYS + date.day - 1;
    case 'winterfest':
      return yearLength(date.year) - WINTERFEST_DAYS + date.day - 1;
  }
}

function fromIndex(year: number, idx: number): RamonianDate {
  const sf = summerfestLength(year);
  if (idx < HALF_YEAR_MONTHS_DAYS) {
    return { kind: 'month', year, month: Math.floor(idx / DAYS_PER_MONTH) + 1, day: (idx % DAYS_PER_MONTH) + 1 };
  }
  if (idx < HALF_YEAR_MONTHS_DAYS + sf) {
    return { kind: 'summerfest', year, day: idx - HALF_YEAR_MONTHS_DAYS + 1 };
  }
  if (idx < yearLength(year) - WINTERFEST_DAYS) {
    const i = idx - sf;
    return { kind: 'month', year, month: Math.floor(i / DAYS_PER_MONTH) + 1, day: (i % DAYS_PER_MONTH) + 1 };
  }
  return { kind: 'winterfest', year, day: idx - (yearLength(year) - WINTERFEST_DAYS) + 1 };
}

export function gregorianToRamonian(g: GregorianDate): RamonianDate {
  if (!isValidGregorian(g)) throw new RangeError(`Invalid Gregorian date: ${g.year}-${g.month}-${g.day}`);
  const day = daysFromCivil(g.year, g.month, g.day);
  let year = Math.floor((day - EPOCH_DAY) / 365.2425);
  while (yearStartDay(year + 1) <= day) year++;
  while (yearStartDay(year) > day) year--;
  return fromIndex(year, day - yearStartDay(year));
}

export function isValidRamonian(date: RamonianDate): boolean {
  if (!Number.isInteger(date.year) || !Number.isInteger(date.day) || date.day < 1) return false;
  switch (date.kind) {
    case 'month':
      return Number.isInteger(date.month) && date.month >= 1 && date.month <= MONTHS && date.day <= DAYS_PER_MONTH;
    case 'summerfest':
      return date.day <= summerfestLength(date.year);
    case 'winterfest':
      return date.day <= WINTERFEST_DAYS;
  }
}

export function ramonianToGregorian(date: RamonianDate): GregorianDate {
  if (!isValidRamonian(date)) throw new RangeError('Invalid Ramonian date');
  return civilFromDays(yearStartDay(date.year) + indexInYear(date));
}

/** 0 = Tuesday … 5 = Sunday; null for festival days (they sit outside the week). */
export function weekdayIndex(date: RamonianDate): number | null {
  return date.kind === 'month' ? (date.day - 1) % DAYS_PER_WEEK : null;
}

/** 1-5 for days inside a month; null for festival days. */
export function weekOfMonth(date: RamonianDate): number | null {
  return date.kind === 'month' ? Math.floor((date.day - 1) / DAYS_PER_WEEK) + 1 : null;
}

export function isLeapDay(date: RamonianDate): boolean {
  return date.kind === 'summerfest' && date.day === 3;
}

/** Whether the date lies before Year 0 ("Before Ramon") (the Ramonian era begins Dec 22, 1979). */
export function isBeforeRamon(date: RamonianDate): boolean {
  return date.year < 0;
}

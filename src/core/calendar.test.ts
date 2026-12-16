import { describe, expect, it } from 'vitest';
import {
  gregorianToRamonian,
  ramonianToGregorian,
  isRamonianLeap,
  yearLength,
  weekdayIndex,
  isLeapDay,
  type GregorianDate,
} from './calendar';
import { formatRamonian } from './names';

const g = (year: number, month: number, day: number): GregorianDate => ({ year, month, day });

describe('epoch and year boundaries', () => {
  it('Dec 22, 1979 is Mone 1, Year 0', () => {
    expect(gregorianToRamonian(g(1979, 12, 22))).toEqual({ kind: 'month', year: 0, month: 1, day: 1 });
  });

  it('Dec 21 is Winterfest 3 of the previous year', () => {
    expect(gregorianToRamonian(g(1980, 12, 21))).toEqual({ kind: 'winterfest', year: 0, day: 3 });
    expect(gregorianToRamonian(g(1980, 12, 22))).toEqual({ kind: 'month', year: 1, month: 1, day: 1 });
  });

  it('Dec 22, 2026 begins Year 47', () => {
    expect(gregorianToRamonian(g(2026, 12, 22))).toEqual({ kind: 'month', year: 47, month: 1, day: 1 });
  });
});

describe('leap years', () => {
  it('is every fourth year, except centuries not divisible by 400', () => {
    expect(isRamonianLeap(0)).toBe(true); // Summerfest in 1980
    expect(isRamonianLeap(1)).toBe(false);
    expect(isRamonianLeap(48)).toBe(true); // 2028
    expect(isRamonianLeap(100)).toBe(false); // century
    expect(isRamonianLeap(120)).toBe(true); // an ordinary fourth year
    expect(isRamonianLeap(400)).toBe(true); // divisible by 400
    expect(isRamonianLeap(-4)).toBe(true);
    expect(isRamonianLeap(-100)).toBe(false);
  });

  it('matches the rule stated on the rules page', () => {
    const mod = (n: number, m: number) => ((n % m) + m) % m;
    for (let year = -1000; year <= 2000; year++) {
      const everyFourth = mod(year, 4) === 0;
      const century = mod(year, 100) === 0;
      const fourthCentury = mod(year, 400) === 0;
      expect(isRamonianLeap(year)).toBe(everyFourth && (!century || fourthCentury));
    }
  });

  it('year starts drift from Dec 22 where the Ramonian and Gregorian leap rules differ', () => {
    expect(gregorianToRamonian(g(2079, 12, 22))).toEqual({ kind: 'month', year: 100, month: 1, day: 1 });
    expect(yearLength(100)).toBe(365); // 2080 is a Gregorian leap year, but Year 100 is not
    expect(gregorianToRamonian(g(2080, 12, 21))).toEqual({ kind: 'month', year: 101, month: 1, day: 1 });
    expect(ramonianToGregorian({ kind: 'month', year: 121, month: 1, day: 1 })).toEqual(g(2100, 12, 22));
  });

  it('has 366 days in leap years and 365 otherwise', () => {
    expect(yearLength(0)).toBe(366);
    expect(yearLength(1)).toBe(365);
  });

  it('Moseven 1 is always Jun 22', () => {
    for (const year of [0, 1, 48, 49, 121]) {
      expect(ramonianToGregorian({ kind: 'month', year, month: 7, day: 1 })).toEqual(g(1980 + year, 6, 22));
    }
  });

  it('Summerfest is Jun 20-21 normally and Jun 19-21 in leap years', () => {
    expect(ramonianToGregorian({ kind: 'summerfest', year: 1, day: 1 })).toEqual(g(1981, 6, 20));
    expect(ramonianToGregorian({ kind: 'summerfest', year: 0, day: 1 })).toEqual(g(1980, 6, 19));
    expect(isLeapDay({ kind: 'summerfest', year: 0, day: 3 })).toBe(true);
    expect(() => ramonianToGregorian({ kind: 'summerfest', year: 1, day: 3 })).toThrow(RangeError);
  });

  it('Winterfest is always Dec 19-21', () => {
    for (const year of [0, 1]) {
      const start = 1980 + year;
      expect(ramonianToGregorian({ kind: 'winterfest', year, day: 1 })).toEqual(g(start, 12, 19));
      expect(ramonianToGregorian({ kind: 'winterfest', year, day: 3 })).toEqual(g(start, 12, 21));
    }
  });
});

describe('weekdays', () => {
  it('every month starts on Tuesday and ends on Sunday', () => {
    for (let month = 1; month <= 12; month++) {
      expect(weekdayIndex({ kind: 'month', year: 3, month, day: 1 })).toBe(0);
      expect(weekdayIndex({ kind: 'month', year: 3, month, day: 30 })).toBe(5);
    }
  });

  it('festival days have no weekday', () => {
    expect(weekdayIndex({ kind: 'summerfest', year: 3, day: 1 })).toBeNull();
    expect(weekdayIndex({ kind: 'winterfest', year: 3, day: 1 })).toBeNull();
  });
});

describe('round trips', () => {
  it('converts every day from 1900 to 2200 and back', () => {
    let d = g(1900, 1, 1);
    let count = 0;
    const seen = new Set<string>();
    while (d.year < 2200) {
      const r = gregorianToRamonian(d);
      expect(ramonianToGregorian(r)).toEqual(d);
      seen.add(JSON.stringify(r));
      d = nextDay(d);
      count++;
    }
    expect(seen.size).toBe(count); // no two Gregorian days share a Ramonian date
  });

  it('labels dates before Year 0 as Before Ramon', () => {
    const r = gregorianToRamonian(g(1979, 12, 21));
    expect(r).toEqual({ kind: 'winterfest', year: -1, day: 3 });
    expect(formatRamonian(r, 'en')).toBe('Winterfest 3, Year -1 (Before Ramon)');
    expect(formatRamonian(r, 'es')).toBe('Güinterfés 3, Año -1 (Antes de Ramon)');
  });
});

describe('formatting', () => {
  it('formats English and Spanish', () => {
    const d = { kind: 'month', year: 47, month: 1, day: 1 } as const;
    expect(formatRamonian(d, 'en', { weekday: true })).toBe('Tuesday, 1 Mone, Year 47');
    expect(formatRamonian(d, 'es', { weekday: true })).toBe('Martes, 1 de Mesuno, Año 47');
    expect(formatRamonian({ kind: 'summerfest', year: 1, day: 2 }, 'es')).toBe('Samerfés 2, Año 1');
  });
});

function nextDay({ year, month, day }: GregorianDate): GregorianDate {
  const lengths = [31, (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day < lengths[month - 1]) return { year, month, day: day + 1 };
  return month === 12 ? { year: year + 1, month: 1, day: 1 } : { year, month: month + 1, day: 1 };
}

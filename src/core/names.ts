import { type RamonianDate, type GregorianDate, weekdayIndex, isBeforeRamon } from './calendar';

export type Lang = 'es' | 'en';

/** Label for dates earlier than Year 0. */
export const BEFORE_RAMON: Record<Lang, string> = { en: 'Before Ramon', es: 'Antes de Ramon' };

export const MONTH_NAMES: Record<Lang, string[]> = {
  en: ['Mone', 'Motwo', 'Mothree', 'Mofour', 'Mofive', 'Mosix', 'Moseven', 'Moeight', 'Monine', 'Moten', 'Moeleven', 'Motwelve'],
  es: ['Mesuno', 'Mesdós', 'Mestrés', 'Mescuá', 'Mescín', 'Meséis', 'Mesiete', 'Mocho', 'Mesnué', 'Mesdiez', 'Monce', 'Mesdoz'],
};

export const WEEKDAY_NAMES: Record<Lang, string[]> = {
  en: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  es: ['martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
};

export const FESTIVAL_NAMES: Record<Lang, { summerfest: string; winterfest: string }> = {
  en: { summerfest: 'Summerfest', winterfest: 'Winterfest' },
  es: { summerfest: 'Samerfés', winterfest: 'Güinterfés' },
};

const GREGORIAN_MONTHS: Record<Lang, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
};

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Year 47" / "Año 47"; years before Year 0 are negative. */
export function formatYear(year: number, lang: Lang): string {
  const label = lang === 'es' ? 'Año' : 'Year';
  return `${label} ${year}`;
}

export function formatRamonian(date: RamonianDate, lang: Lang, opts: { weekday?: boolean } = {}): string {
  const year = formatYear(date.year, lang);
  let core: string;
  if (date.kind === 'month') {
    const month = MONTH_NAMES[lang][date.month - 1];
    const wd = opts.weekday ? weekdayIndex(date) : null;
    if (lang === 'es') {
      core = `${date.day} de ${month}, ${year}`;
      if (wd !== null) core = `${capitalize(WEEKDAY_NAMES.es[wd])}, ${core}`;
    } else if (wd !== null) {
      core = `${WEEKDAY_NAMES.en[wd]}, ${date.day} ${month}, ${year}`;
    } else {
      core = `${month} ${date.day}, ${year}`;
    }
  } else {
    core = `${FESTIVAL_NAMES[lang][date.kind]} ${date.day}, ${year}`;
  }
  return isBeforeRamon(date) ? `${core} (${BEFORE_RAMON[lang]})` : core;
}

export function formatGregorian(g: GregorianDate, lang: Lang): string {
  const month = GREGORIAN_MONTHS[lang][g.month - 1];
  return lang === 'es' ? `${g.day} de ${month} de ${g.year}` : `${month} ${g.day}, ${g.year}`;
}

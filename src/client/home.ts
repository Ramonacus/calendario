import { gregorianToRamonian, isLeapDay, type RamonianDate } from '../core/calendar';
import { formatRamonian, type Lang } from '../core/names';
import { T } from '../i18n/strings';
import { todayGregorian } from './accent';

const root = document.querySelector<HTMLElement>('[data-home]')!;
const lang = root.dataset.lang as Lang;
const t = T[lang];

function describe(d: RamonianDate): string {
  return formatRamonian(d, lang, { weekday: true }) + (isLeapDay(d) ? ` (${t.leapDay})` : '');
}

document.getElementById('today-ramonian')!.textContent = describe(gregorianToRamonian(todayGregorian()));

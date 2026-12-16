import {
  gregorianToRamonian,
  ramonianToGregorian,
  isValidGregorian,
  isValidRamonian,
  isLeapDay,
  type RamonianDate,
} from '../core/calendar';
import { formatGregorian, formatRamonian, type Lang } from '../core/names';
import { T } from '../i18n/strings';
import { todayGregorian } from './accent';

const root = document.querySelector<HTMLElement>('[data-converter]')!;
const lang = root.dataset.lang as Lang;
const t = T[lang];

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;

function describe(d: RamonianDate): string {
  return formatRamonian(d, lang, { weekday: true }) + (isLeapDay(d) ? ` (${t.leapDay})` : '');
}

const now = todayGregorian();

// Direction toggle: only one panel is visible at a time
const modes = [
  { button: $('mode-g'), panel: $('panel-g') },
  { button: $('mode-r'), panel: $('panel-r') },
];
for (const active of modes) {
  active.button.addEventListener('click', () => {
    for (const m of modes) {
      const on = m === active;
      m.button.setAttribute('aria-pressed', String(on));
      m.panel.hidden = !on;
    }
  });
}

// Gregorian -> Ramonian
const gInput = $<HTMLInputElement>('g-input');
const gResult = $('g-result');
gInput.valueAsDate = new Date(Date.UTC(now.year, now.month - 1, now.day));

function updateG() {
  const [y, m, d] = gInput.value.split('-').map(Number);
  const g = { year: y, month: m, day: d };
  gResult.textContent = gInput.value && isValidGregorian(g) ? describe(gregorianToRamonian(g)) : t.invalid;
}
gInput.addEventListener('input', updateG);
updateG();

// Ramonian -> Gregorian
const rYear = $<HTMLInputElement>('r-year');
const rKind = $<HTMLSelectElement>('r-kind');
const rDay = $<HTMLInputElement>('r-day');
const rResult = $('r-result');
const rToday = gregorianToRamonian(now);
rYear.value = String(rToday.year);
rKind.value = rToday.kind === 'month' ? `m${rToday.month}` : rToday.kind;
rDay.value = String(rToday.day);

function updateR() {
  const year = Number(rYear.value);
  const day = Number(rDay.value);
  const kind = rKind.value;
  const date: RamonianDate = kind.startsWith('m')
    ? { kind: 'month', year, month: Number(kind.slice(1)), day }
    : { kind: kind as 'summerfest' | 'winterfest', year, day };
  rResult.textContent = rYear.value && rDay.value && isValidRamonian(date) ? formatGregorian(ramonianToGregorian(date), lang) : t.invalid;
}
[rYear, rKind, rDay].forEach((el) => el.addEventListener('input', updateR));
updateR();

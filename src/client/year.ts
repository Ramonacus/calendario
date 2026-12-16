import { gregorianToRamonian, isRamonianLeap, summerfestLength, DAYS_PER_MONTH, DAYS_PER_WEEK, type RamonianDate } from '../core/calendar';
import { MONTH_NAMES, WEEKDAY_NAMES, FESTIVAL_NAMES, formatYear, type Lang } from '../core/names';
import { T } from '../i18n/strings';
import { hueFor, todayGregorian } from './accent';

const root = document.querySelector<HTMLElement>('[data-year-view]')!;
const lang = root.dataset.lang as Lang;
const t = T[lang];
const todayRam = gregorianToRamonian(todayGregorian());

function currentYear(): number {
  const params = new URLSearchParams(location.search);
  const q = Number(params.get('y'));
  return params.has('y') && Number.isInteger(q) ? q : todayRam.year;
}

function sameDay(a: RamonianDate, b: RamonianDate): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function dayCell(date: RamonianDate): HTMLTableCellElement {
  const td = el('td', String(date.day));
  if (sameDay(date, todayRam)) {
    td.classList.add('today');
    td.setAttribute('aria-current', 'date');
  }
  return td;
}

function table(caption: string, hue: number): HTMLTableElement {
  const tbl = el('table', undefined, 'cal');
  tbl.style.setProperty('--hue', String(hue));
  tbl.append(el('caption', caption));
  return tbl;
}

function monthTable(year: number, month: number): HTMLTableElement {
  const tbl = table(MONTH_NAMES[lang][month - 1], hueFor('month', month));

  const headRow = el('tr');
  for (const name of WEEKDAY_NAMES[lang]) {
    const th = el('th', name.slice(0, 3));
    th.scope = 'col';
    th.setAttribute('aria-label', name);
    headRow.append(th);
  }
  const head = el('thead');
  head.append(headRow);
  tbl.append(head);

  const body = el('tbody');
  for (let first = 1; first <= DAYS_PER_MONTH; first += DAYS_PER_WEEK) {
    const row = el('tr');
    for (let day = first; day < first + DAYS_PER_WEEK; day++) {
      row.append(dayCell({ kind: 'month', year, month, day }));
    }
    body.append(row);
  }
  tbl.append(body);
  return tbl;
}

/** Festival days sit outside the week, so they get a single row with no weekday header. */
function festivalTable(kind: 'summerfest' | 'winterfest', year: number, count: number): HTMLTableElement {
  const tbl = table(FESTIVAL_NAMES[lang][kind], hueFor(kind));
  tbl.classList.add('festival');
  const row = el('tr');
  for (let day = 1; day <= count; day++) {
    row.append(dayCell({ kind, year, day }));
  }
  const body = el('tbody');
  body.append(row);
  tbl.append(body);
  return tbl;
}

/** One row of the year layout. Every block uses the same column grid, so all tables share one width. */
function block(...tables: HTMLTableElement[]): HTMLElement {
  const div = el('div', undefined, 'year-block');
  div.append(...tables);
  return div;
}

const yearNumber = document.getElementById('year-number') as HTMLButtonElement;
const yearInput = document.getElementById('year-input') as HTMLInputElement;
const INTEGER = /^-?\d+$/;

function openEditor() {
  yearInput.value = String(currentYear());
  yearInput.removeAttribute('aria-invalid');
  yearNumber.hidden = true;
  yearInput.hidden = false;
  yearInput.focus();
  yearInput.select();
}

function closeEditor() {
  yearInput.hidden = true;
  yearNumber.hidden = false;
}

/** Applies the typed year if it is a valid integer; otherwise flags it and keeps the editor open. */
function commitEditor(): boolean {
  const value = yearInput.value.trim();
  if (!INTEGER.test(value)) {
    yearInput.setAttribute('aria-invalid', 'true');
    return false;
  }
  closeEditor();
  go(Number(value));
  yearNumber.focus();
  return true;
}

yearNumber.addEventListener('click', openEditor);
// Keep only an optional leading minus and digits as the user types.
yearInput.addEventListener('input', () => {
  yearInput.value = yearInput.value.replace(/[^\d-]/g, '').replace(/(?!^)-/g, '');
  yearInput.removeAttribute('aria-invalid');
});
yearInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    commitEditor();
  } else if (e.key === 'Escape') {
    closeEditor();
    yearNumber.focus();
  }
});
// Leaving the field applies a valid year and discards an invalid one.
yearInput.addEventListener('blur', () => {
  if (!yearInput.hidden && !commitEditor()) closeEditor();
});

function render() {
  const year = currentYear();
  yearNumber.textContent = String(year);
  const suffix = document.getElementById('year-suffix')!;
  suffix.textContent = year < 0 ? `(${t.beforeRamonShort})` : '';
  if (year < 0) suffix.setAttribute('aria-label', t.beforeRamon);
  else suffix.removeAttribute('aria-label');
  document.getElementById('year-leap')!.hidden = !isRamonianLeap(year);

  const months = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => monthTable(year, from + i));

  document.getElementById('year-body')!.replaceChildren(
    block(...months(1, 6)),
    block(festivalTable('summerfest', year, summerfestLength(year))),
    block(...months(7, 12)),
    block(festivalTable('winterfest', year, 3)),
  );
  document.title = `${formatYear(year, lang)} · ${t.siteName}`;
}

function go(year: number) {
  const url = new URL(location.href);
  url.searchParams.set('y', String(year));
  history.pushState({}, '', url);
  render();
}

document.getElementById('year-prev')!.addEventListener('click', () => go(currentYear() - 1));
document.getElementById('year-next')!.addEventListener('click', () => go(currentYear() + 1));
document.getElementById('year-today')!.addEventListener('click', () => go(todayRam.year));
window.addEventListener('popstate', render);
render();

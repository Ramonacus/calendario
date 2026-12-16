import { gregorianToRamonian } from '../core/calendar';

// Winter blues -> spring greens -> summer ambers -> autumn reds -> back to cold violets.
const MONTH_HUES = [215, 200, 170, 130, 95, 55, 40, 28, 15, 355, 300, 250];
const SUMMERFEST_HUE = 48;
const WINTERFEST_HUE = 230;

export function hueFor(kind: 'month' | 'summerfest' | 'winterfest', month?: number): number {
  if (kind === 'summerfest') return SUMMERFEST_HUE;
  if (kind === 'winterfest') return WINTERFEST_HUE;
  return MONTH_HUES[(month ?? 1) - 1];
}

export function todayGregorian(): { year: number; month: number; day: number } {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

const today = gregorianToRamonian(todayGregorian());
document.documentElement.style.setProperty('--hue', String(hueFor(today.kind, today.kind === 'month' ? today.month : undefined)));

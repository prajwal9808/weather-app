import type { Units } from '../types';

export const cToF = (celsius: number): number => (celsius * 9) / 5 + 32;

export function tempValue(celsius: number, units: Units): number {
  return Math.round(units === 'metric' ? celsius : cToF(celsius));
}

/** Returns e.g. "26°" or "79°". */
export function formatTemp(celsius: number, units: Units): string {
  return `${tempValue(celsius, units)}°`;
}

/** Returns e.g. "26" or "79". */
export function formatTempNumber(celsius: number, units: Units): string {
  return `${tempValue(celsius, units)}`;
}

export function tempUnitLabel(units: Units): string {
  return units === 'metric' ? '°C' : '°F';
}

export function windValue(kmh: number, units: Units): number {
  return Math.round(units === 'metric' ? kmh : kmh * 0.621371);
}

export function formatWind(kmh: number, units: Units): string {
  const value = windValue(kmh, units);
  return `${value} ${units === 'metric' ? 'km/h' : 'mph'}`;
}

export function formatWindNumber(kmh: number, units: Units): string {
  return `${windValue(kmh, units)}`;
}

export function windUnitLabel(units: Units): string {
  return units === 'metric' ? 'km/h' : 'mph';
}

/** "2026-12-20T15:00" -> "3 PM" */
export function formatHour(iso: string): string {
  const hour = Number(iso.slice(11, 13));
  if (!Number.isFinite(hour)) return '';
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display} ${suffix}`;
}

/** "2026-12-20T15:30" -> "3:30 PM" */
export function formatTime(iso: string): string {
  const hour = Number(iso.slice(11, 13));
  const minute = Number(iso.slice(14, 16));
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return '';
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function getLocalHour(iso: string): number {
  const hour = Number(iso.slice(11, 13));
  return Number.isFinite(hour) ? hour : new Date().getHours();
}

export function getLocalMinutes(iso: string): number {
  const hour = Number(iso.slice(11, 13));
  const minute = Number(iso.slice(14, 16));
  return (Number.isFinite(hour) ? hour : 0) * 60 + (Number.isFinite(minute) ? minute : 0);
}

export function getGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseDateOnly(dateStr: string): Date {
  const [year, month, day] = dateStr.slice(0, 10).split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

/** "2026-12-20" -> "Sunday, 20 December" */
export function formatDateLong(dateStr: string): string {
  const date = parseDateOnly(dateStr);
  const weekday = DAYS_LONG[date.getDay()] ?? '';
  return `${weekday}, ${date.getDate()} ${MONTHS_LONG[date.getMonth()] ?? ''}`;
}

/** "2026-12-20" -> "20 December 2026" */
export function formatDateFull(dateStr: string): string {
  const date = parseDateOnly(dateStr);
  return `${date.getDate()} ${MONTHS_LONG[date.getMonth()] ?? ''} ${date.getFullYear()}`;
}

/** "2026-12-20" -> "Sun" */
export function formatWeekdayShort(dateStr: string, isToday = false): string {
  if (isToday) return 'Today';
  return DAYS_SHORT[parseDateOnly(dateStr).getDay()] ?? '';
}

/** "2026-12-20" -> "Wednesday" */
export function formatWeekdayLong(dateStr: string): string {
  return DAYS_LONG[parseDateOnly(dateStr).getDay()] ?? '';
}

/** "2026-12-20" -> "20 Dec" */
export function formatDateShort(dateStr: string): string {
  const date = parseDateOnly(dateStr);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()] ?? ''}`;
}

export function relativeUpdated(fetchedAt: number, now: number): string {
  const diffSeconds = Math.max(0, Math.round((now - fetchedAt) / 1000));
  if (diffSeconds < 45) return 'Updated just now';
  const minutes = Math.round(diffSeconds / 60);
  if (minutes < 60) return `Updated ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return `Updated ${hours} hr${hours === 1 ? '' : 's'} ago`;
}

const COMPASS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
];

export function degreesToCompass(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  return COMPASS[Math.round(normalized / 22.5) % 16] ?? 'N';
}

export function formatDaylight(seconds: number): string {
  const totalMinutes = Math.max(0, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function formatCoordinate(value: number): string {
  return value.toFixed(4);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

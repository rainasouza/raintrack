/**
 * Datas sempre como string ISO "AAAA-MM-DD". Toda conta é feita em UTC para
 * nunca sofrer com fuso horário/horário de verão ao somar dias.
 */

export const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
export const MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function toUTC(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Data de hoje no fuso da cidade (Fernando de Noronha, Manaus e Acre têm fusos diferentes). */
export function todayIn(timeZone: string): string {
  try {
    const s = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    if (ISO_RE.test(s)) return s;
  } catch {
    // fuso inválido: cai no fallback abaixo
  }
  const now = new Date();
  return fromUTC(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function addDays(iso: string, n: number): string {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTC(d);
}

/** Quantidade de dias entre as duas datas, contando as duas pontas. */
export function daysInclusive(start: string, end: string): number {
  return Math.round((toUTC(end).getTime() - toUTC(start).getTime()) / 86_400_000) + 1;
}

export function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export const minIso = (a: string, b: string) => (a < b ? a : b);
export const maxIso = (a: string, b: string) => (a > b ? a : b);

/** "2026-11-05" -> "05/11/2026" */
export function formatBr(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** "5/11/2026" -> "2026-11-05"; null se a data não existir (ex.: 31/02). */
export function parseBr(text: string): string | null {
  const match = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const [, d, m, y] = match;
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  return fromUTC(toUTC(iso)) === iso ? iso : null;
}

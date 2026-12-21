import type { DailyRain } from '../api/types';

/** Soma a precipitação ignorando dias sem dado (null). */
export function totalRain(days: DailyRain[]): number {
  return days.reduce((sum, d) => sum + (d.mm ?? 0), 0);
}

/** Quantos dias tiveram chuva relevante (>= 1 mm, critério usual em climatologia). */
export function rainyDays(days: DailyRain[], thresholdMm = 1): number {
  return days.filter((d) => (d.mm ?? 0) >= thresholdMm).length;
}

const mmFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatMm(value: number): string {
  return `${mmFormatter.format(value)} mm`;
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** "2026-12-19" -> "Sáb". Faz o parse manual para evitar o deslocamento de fuso do `new Date(iso)`. */
export function weekdayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

/** "2026-12-19" -> "19/12" */
export function shortDateLabel(isoDate: string): string {
  const [, m, d] = isoDate.split('-');
  return `${d}/${m}`;
}

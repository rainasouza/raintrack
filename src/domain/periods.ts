import { addDays, daysInclusive, formatBr, lastDayOfMonth, maxIso, minIso, MONTH_NAMES, parseBr } from './dates';

export type Period =
  | { kind: 'hours24' }
  | { kind: 'lastDays'; days: 7 | 15 | 30 }
  | { kind: 'month'; year: number; month: number } // month: 1..12
  | { kind: 'year'; year: number }
  | { kind: 'custom'; start: string; end: string };

export type DateRange = { start: string; end: string };

/** Primeiro dia disponível no histórico da Open-Meteo (reanálise ERA5). */
export const MIN_DATE = '1940-01-01';
/** Acima disso o gráfico agrupa por mês. */
export const MAX_DAILY_BARS = 92;
/** Limite do intervalo personalizado, para manter a resposta leve. */
export const MAX_CUSTOM_DAYS = 366 * 5;

/**
 * Converte o período escolhido em datas concretas. O dia de hoje nunca entra:
 * ele ainda não terminou e somaria uma chuva parcial.
 */
export function resolveRange(period: Exclude<Period, { kind: 'hours24' }>, today: string): DateRange {
  const yesterday = addDays(today, -1);
  switch (period.kind) {
    case 'lastDays':
      return { start: addDays(yesterday, -(period.days - 1)), end: yesterday };
    case 'month': {
      const mm = String(period.month).padStart(2, '0');
      const start = `${period.year}-${mm}-01`;
      const end = `${period.year}-${mm}-${lastDayOfMonth(period.year, period.month)}`;
      return { start, end: minIso(end, yesterday) };
    }
    case 'year':
      return { start: `${period.year}-01-01`, end: minIso(`${period.year}-12-31`, yesterday) };
    case 'custom':
      return { start: maxIso(period.start, MIN_DATE), end: minIso(period.end, yesterday) };
  }
}

/** Valida o intervalo digitado; devolve as datas ISO ou a mensagem de erro. */
export function parseCustomRange(
  startText: string,
  endText: string,
  today: string,
): { ok: true; start: string; end: string } | { ok: false; error: string } {
  const start = parseBr(startText);
  const end = parseBr(endText);
  if (!start || !end) return { ok: false, error: 'Use datas válidas no formato DD/MM/AAAA.' };
  if (start > end) return { ok: false, error: 'A data inicial precisa ser anterior à final.' };
  if (start < MIN_DATE) return { ok: false, error: 'O histórico começa em 01/01/1940.' };
  if (start >= today) return { ok: false, error: 'Escolha um período até ontem.' };
  if (daysInclusive(start, minIso(end, addDays(today, -1))) > MAX_CUSTOM_DAYS) {
    return { ok: false, error: 'Escolha um intervalo de até 5 anos.' };
  }
  return { ok: true, start, end };
}

export function periodLabel(period: Period): string {
  switch (period.kind) {
    case 'hours24':
      return 'Últimas 24 horas';
    case 'lastDays':
      return `Últimos ${period.days} dias`;
    case 'month':
      return `${MONTH_NAMES[period.month - 1]} de ${period.year}`;
    case 'year':
      return `Ano de ${period.year}`;
    case 'custom':
      return `${formatBr(period.start)} a ${formatBr(period.end)}`;
  }
}

export function periodKey(period: Period): string {
  return JSON.stringify(period);
}

import type { DailyRain } from '../api/types';
import { MONTH_SHORT } from './dates';
import { RAIN_THRESHOLD_MM } from './stats';
import { percentile } from './trend';

/** Período de referência da normal climatológica (padrão OMM). */
export const BASE_START = 1991;
export const BASE_END = 2020;
/** Fração mínima de dias com dado para um mês/ano contar como completo. */
const MIN_COVERAGE = 0.95;

export type MonthKey = string; // "AAAA-MM"

/** Totais mensais apenas de meses com cobertura suficiente. */
export function monthlyTotals(days: DailyRain[]): Map<MonthKey, number> {
  const acc = new Map<MonthKey, { sum: number; n: number; total: number }>();
  for (const d of days) {
    const k = d.date.slice(0, 7);
    const a = acc.get(k) ?? { sum: 0, n: 0, total: 0 };
    a.total++;
    if (d.mm !== null) {
      a.sum += d.mm;
      a.n++;
    }
    acc.set(k, a);
  }
  const out = new Map<MonthKey, number>();
  for (const [k, a] of acc) {
    const [y, m] = k.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    if (a.n >= daysInMonth * MIN_COVERAGE) out.set(k, a.sum);
  }
  return out;
}

export type MonthNormal = { month: number; mean: number; median: number; p20: number; p40: number; p60: number; p80: number; n: number };

export type Normals = {
  months: MonthNormal[];
  annualMean: number;
  /** Quadra chuvosa: 4 meses consecutivos (com virada de ano) de maior chuva normal. */
  rainySeason: { months: number[]; mean: number; shareOfYear: number };
};

const mk = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

export function computeNormals(totals: Map<MonthKey, number>): Normals | null {
  const months: MonthNormal[] = [];
  for (let m = 1; m <= 12; m++) {
    const vals: number[] = [];
    for (let y = BASE_START; y <= BASE_END; y++) {
      const v = totals.get(mk(y, m));
      if (v !== undefined) vals.push(v);
    }
    if (vals.length < 20) return null; // normal exige a maior parte dos 30 anos
    const q = (p: number) => percentile(vals, p)!;
    months.push({
      month: m,
      mean: vals.reduce((a, b) => a + b, 0) / vals.length,
      median: q(0.5),
      p20: q(0.2),
      p40: q(0.4),
      p60: q(0.6),
      p80: q(0.8),
      n: vals.length,
    });
  }
  const annualMean = months.reduce((a, m) => a + m.mean, 0);
  let best = { start: 1, sum: -1 };
  for (let start = 1; start <= 12; start++) {
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += months[((start - 1 + k) % 12)].mean;
    if (sum > best.sum) best = { start, sum };
  }
  const seasonMonths = [0, 1, 2, 3].map((k) => ((best.start - 1 + k) % 12) + 1);
  return { months, annualMean, rainySeason: { months: seasonMonths, mean: best.sum, shareOfYear: annualMean ? best.sum / annualMean : 0 } };
}

export type QuintileClass = 'muito seco' | 'seco' | 'normal' | 'chuvoso' | 'muito chuvoso';

/** Classificação por quintis da normal (1991–2020) do mesmo mês. */
export function classifyMonth(value: number, n: MonthNormal): QuintileClass {
  if (value < n.p20) return 'muito seco';
  if (value < n.p40) return 'seco';
  if (value <= n.p60) return 'normal';
  if (value <= n.p80) return 'chuvoso';
  return 'muito chuvoso';
}

export const seasonLabel = (months: number[]) => months.map((m) => MONTH_SHORT[m - 1]).join('–');

/** Índices anuais de precipitação (ETCCDI) para anos completos. */
export type AnnualIndices = {
  year: number;
  /** Total anual (todos os dias). */
  total: number;
  /** Total na quadra chuvosa (null se incompleta). */
  season: number | null;
  wetDays: number;
  r10: number;
  r20: number;
  rx1day: number;
  rx1date: string;
  rx5day: number;
  /** Maior sequência de dias secos (< 1 mm) dentro do ano. */
  cdd: number;
  cwd: number;
  sdii: number;
  /** Soma da chuva em dias acima do P95 dos dias chuvosos do período-base. */
  r95p: number;
};

export function wetDayPercentiles(days: DailyRain[]): { p95: number; p99: number } | null {
  const wet = days
    .filter((d) => d.mm !== null && d.mm >= RAIN_THRESHOLD_MM && Number(d.date.slice(0, 4)) >= BASE_START && Number(d.date.slice(0, 4)) <= BASE_END)
    .map((d) => d.mm as number);
  if (wet.length < 100) return null;
  return { p95: percentile(wet, 0.95)!, p99: percentile(wet, 0.99)! };
}

export function annualIndices(days: DailyRain[], seasonMonths: number[], p95: number): AnnualIndices[] {
  const byYear = new Map<number, DailyRain[]>();
  for (const d of days) {
    const y = Number(d.date.slice(0, 4));
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push(d);
  }
  const totals = monthlyTotals(days);
  const wraps = seasonMonths[3] < seasonMonths[0];

  const out: AnnualIndices[] = [];
  for (const [year, list] of byYear) {
    const daysInYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
    const valid = list.filter((d) => d.mm !== null);
    if (list.length < daysInYear || valid.length < daysInYear * MIN_COVERAGE) continue; // ano incompleto

    let total = 0, wetDays = 0, wetSum = 0, r10 = 0, r20 = 0, r95p = 0;
    let rx1day = -1, rx1date = '', rx5day = 0, cdd = 0, cwd = 0, dryRun = 0, wetRun = 0;
    const window: number[] = [];
    for (const d of list) {
      const v = d.mm ?? 0;
      if (d.mm !== null) total += v;
      if (v >= RAIN_THRESHOLD_MM) {
        wetDays++;
        wetSum += v;
        wetRun++;
        dryRun = 0;
        if (v > p95) r95p += v;
      } else {
        dryRun = d.mm === null ? 0 : dryRun + 1;
        wetRun = 0;
      }
      cdd = Math.max(cdd, dryRun);
      cwd = Math.max(cwd, wetRun);
      if (v >= 10) r10++;
      if (v >= 20) r20++;
      if (v > rx1day) {
        rx1day = v;
        rx1date = d.date;
      }
      window.push(v);
      if (window.length > 5) window.shift();
      if (window.length === 5) rx5day = Math.max(rx5day, window.reduce((a, b) => a + b, 0));
    }

    // Quadra chuvosa atribuída ao ano em que começa (ex.: nov/ano–fev/ano+1).
    let season: number | null = 0;
    for (const m of seasonMonths) {
      const y = wraps && m < seasonMonths[0] ? year + 1 : year;
      const v = totals.get(mk(y, m));
      if (v === undefined) {
        season = null;
        break;
      }
      season += v;
    }

    out.push({ year, total, season, wetDays, r10, r20, rx1day, rx1date, rx5day, cdd, cwd, sdii: wetDays ? wetSum / wetDays : 0, r95p });
  }
  return out.sort((a, b) => a.year - b.year);
}

export function monthKey(y: number, m: number) {
  return mk(y, m);
}

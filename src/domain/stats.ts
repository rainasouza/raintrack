import type { DailyRain, HourlyRain } from '../api/types';
import { MONTH_SHORT } from './dates';

/** Abaixo de 1 mm o dia conta como seco (critério usual da climatologia/INMET). */
export const RAIN_THRESHOLD_MM = 1;

export type DryStreak = { length: number; start: string; end: string };

/** Estatística descritiva de uma amostra. */
export type Descriptive = {
  n: number;
  mean: number;
  median: number;
  /** Desvio-padrão amostral (n − 1). */
  std: number;
  /** Coeficiente de variação (desvio / média), em %. null se a média for 0. */
  cv: number | null;
  min: number;
  max: number;
};

/** Média, mediana, desvio-padrão amostral e CV. null se não houver valores. */
export function describe(values: number[]): Descriptive | null {
  const n = values.length;
  if (n === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const variance = n > 1 ? values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1) : 0;
  const std = Math.sqrt(variance);
  return { n, mean, median, std, cv: mean > 0 ? (std / mean) * 100 : null, min: sorted[0], max: sorted[n - 1] };
}

export type DailyStats = {
  total: number;
  /** Média por dia com dado (dias sem dado não puxam a média para baixo). */
  dailyAverage: number;
  wettest: DailyRain | null;
  rainyDays: number;
  daysWithData: number;
  longestDry: DryStreak | null;
  /** Dias secos seguidos contados a partir do último dia do período. */
  currentDry: number;
  /** Estatística da chuva diária (todos os dias com dado, inclusive os secos). */
  daily: Descriptive | null;
  /** Intensidade média: média da chuva só nos dias chuvosos (índice SDII do ETCCDI). */
  sdii: number | null;
};

const isDry = (d: DailyRain) => d.mm !== null && d.mm < RAIN_THRESHOLD_MM;

export function computeDailyStats(days: DailyRain[]): DailyStats {
  let total = 0;
  let daysWithData = 0;
  let rainyDays = 0;
  let wettest: DailyRain | null = null;
  let longestDry: DryStreak | null = null;
  let run = null as DryStreak | null;

  for (const day of days) {
    if (day.mm !== null) {
      total += day.mm;
      daysWithData++;
      if (day.mm >= RAIN_THRESHOLD_MM) rainyDays++;
      if (day.mm > 0 && (!wettest || day.mm > (wettest.mm ?? 0))) wettest = day;
    }

    if (isDry(day)) {
      run = run ? { ...run, length: run.length + 1, end: day.date } : { length: 1, start: day.date, end: day.date };
      if (!longestDry || run.length > longestDry.length) longestDry = run;
    } else {
      // Dia chuvoso OU sem dado interrompe a sequência (não dá para afirmar que foi seco).
      run = null;
    }
  }

  let currentDry = 0;
  for (let i = days.length - 1; i >= 0 && isDry(days[i]); i--) currentDry++;

  const values = days.map((d) => d.mm).filter((v): v is number => v !== null);
  const wet = values.filter((v) => v >= RAIN_THRESHOLD_MM);

  return {
    daily: describe(values),
    sdii: wet.length ? wet.reduce((a, b) => a + b, 0) / wet.length : null,
    total,
    dailyAverage: daysWithData ? total / daysWithData : 0,
    wettest,
    rainyDays,
    daysWithData,
    longestDry,
    currentDry,
  };
}

export type HourlyStats = { total: number; wettest: HourlyRain | null; rainyHours: number };

export function computeHourlyStats(hours: HourlyRain[]): HourlyStats {
  let total = 0;
  let rainyHours = 0;
  let wettest: HourlyRain | null = null;
  for (const h of hours) {
    if (h.mm === null) continue;
    total += h.mm;
    if (h.mm >= 0.1) rainyHours++;
    if (h.mm > 0 && (!wettest || h.mm > (wettest.mm ?? 0))) wettest = h;
  }
  return { total, wettest, rainyHours };
}

export type MonthlyRain = { key: string; label: string; mm: number };

/** Soma por mês; usado no gráfico do ano e de intervalos longos. */
export function groupByMonth(days: DailyRain[], withYear = false): MonthlyRain[] {
  const map = new Map<string, number>();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    map.set(key, (map.get(key) ?? 0) + (d.mm ?? 0));
  }
  return [...map].map(([key, mm]) => {
    const [y, m] = key.split('-');
    const name = MONTH_SHORT[Number(m) - 1];
    return { key, mm, label: withYear ? `${name}/${y.slice(2)}` : name };
  });
}

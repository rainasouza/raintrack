import type { AgroDay, AgroField } from '../api/agro';
import { MONTH_SHORT } from './dates';
import { computeDailyStats, type DryStreak } from './stats';

/** Tmax a partir da qual o dia conta como estresse térmico (referência comum para milho e feijão). */
export const HEAT_STRESS_C = 35;
/** Temperatura-base padrão para graus-dia (milho: 10 °C). */
export const DEFAULT_BASE_TEMP_C = 10;

type Extreme = { value: number; date: string } | null;

export type AgroStats = {
  tmaxAbs: Extreme;
  tminAbs: Extreme;
  tmeanAvg: number | null;
  rhMeanAvg: number | null;
  rhMinAbs: Extreme;
  windMeanAvg: number | null;
  windMaxAbs: Extreme;
  radiationAvg: number | null;
  precipSum: number;
  et0Sum: number;
  /** Σ(P − ET₀) nos dias em que as duas variáveis existem. */
  balance: number;
  deficitDays: number;
  balanceDays: number;
  /** Índice de aridez P/ET₀ (UNEP). Indicativo em períodos curtos. */
  aridityIndex: number | null;
  heatDays: number;
  /** Graus-dia acumulados: Σ max(0, (Tmax + Tmin)/2 − Tbase). */
  gdd: number;
  longestDry: DryStreak | null;
};

/** Camadas de solo do modelo (ECMWF/ERA5) e sua espessura em mm. */
export const SOIL_LAYERS: { field: AgroField; label: string; thicknessMm: number }[] = [
  { field: 'soil0_7', label: '0–7 cm', thicknessMm: 70 },
  { field: 'soil7_28', label: '7–28 cm', thicknessMm: 210 },
  { field: 'soil28_100', label: '28–100 cm', thicknessMm: 720 },
  { field: 'soil100_255', label: '100–255 cm', thicknessMm: 1550 },
];

/** Camadas que formam a zona radicular considerada (0–100 cm). */
const ROOT_ZONE = SOIL_LAYERS.slice(0, 3);

/**
 * Água armazenada na zona radicular 0–100 cm, em mm:
 * Σ umidade volumétrica (m³/m³) × espessura da camada (mm).
 */
export function rootZoneWater(d: AgroDay): number | null {
  let total = 0;
  for (const layer of ROOT_ZONE) {
    const theta = d[layer.field];
    if (theta === null) return null;
    total += theta * layer.thicknessMm;
  }
  return total;
}

type Dated = { value: number; date: string } | null;

function firstLast(days: AgroDay[], get: (d: AgroDay) => number | null): { start: Dated; end: Dated } {
  let start: Dated = null;
  let end: Dated = null;
  for (const d of days) {
    const v = get(d);
    if (v === null) continue;
    if (!start) start = { value: v, date: d.date };
    end = { value: v, date: d.date };
  }
  return { start, end };
}

export type SoilSummary = {
  layers: { label: string; start: Dated; end: Dated; mean: number | null }[];
  storage: { start: Dated; end: Dated; min: Dated; max: Dated };
  soilTempAvg: number | null;
};

export function soilSummary(days: AgroDay[]): SoilSummary {
  const storageValues = days.map((d) => ({ date: d.date, v: rootZoneWater(d) }));
  let min: Dated = null;
  let max: Dated = null;
  for (const { date, v } of storageValues) {
    if (v === null) continue;
    if (!min || v < min.value) min = { value: v, date };
    if (!max || v > max.value) max = { value: v, date };
  }
  return {
    layers: SOIL_LAYERS.map((l) => ({ label: l.label, ...firstLast(days, (d) => d[l.field]), mean: mean(days, l.field) })),
    storage: { ...firstLast(days, rootZoneWater), min, max },
    soilTempAvg: mean(days, 'soilTemp'),
  };
}

function mean(days: AgroDay[], f: AgroField): number | null {
  let s = 0;
  let n = 0;
  for (const d of days) {
    const v = d[f];
    if (v !== null) {
      s += v;
      n++;
    }
  }
  return n ? s / n : null;
}

function sum(days: AgroDay[], f: AgroField): number {
  return days.reduce((acc, d) => acc + (d[f] ?? 0), 0);
}

function extreme(days: AgroDay[], f: AgroField, kind: 'max' | 'min'): Extreme {
  let best: Extreme = null;
  for (const d of days) {
    const v = d[f];
    if (v === null) continue;
    if (!best || (kind === 'max' ? v > best.value : v < best.value)) best = { value: v, date: d.date };
  }
  return best;
}

export function computeAgroStats(days: AgroDay[], baseTemp = DEFAULT_BASE_TEMP_C): AgroStats {
  let balance = 0;
  let deficitDays = 0;
  let balanceDays = 0;
  let pForAi = 0;
  let etForAi = 0;
  let heatDays = 0;
  let gdd = 0;

  for (const d of days) {
    if (d.precip !== null && d.et0 !== null) {
      const b = d.precip - d.et0;
      balance += b;
      balanceDays++;
      if (b < 0) deficitDays++;
      pForAi += d.precip;
      etForAi += d.et0;
    }
    if (d.tmax !== null && d.tmax >= HEAT_STRESS_C) heatDays++;
    if (d.tmax !== null && d.tmin !== null) gdd += Math.max(0, (d.tmax + d.tmin) / 2 - baseTemp);
  }

  return {
    tmaxAbs: extreme(days, 'tmax', 'max'),
    tminAbs: extreme(days, 'tmin', 'min'),
    tmeanAvg: mean(days, 'tmean'),
    rhMeanAvg: mean(days, 'rhMean'),
    rhMinAbs: extreme(days, 'rhMin', 'min'),
    windMeanAvg: mean(days, 'windMean'),
    windMaxAbs: extreme(days, 'windMax', 'max'),
    radiationAvg: mean(days, 'radiation'),
    precipSum: sum(days, 'precip'),
    et0Sum: sum(days, 'et0'),
    balance,
    deficitDays,
    balanceDays,
    aridityIndex: etForAi > 0 ? pForAi / etForAi : null,
    heatDays,
    gdd,
    longestDry: computeDailyStats(days.map((d) => ({ date: d.date, mm: d.precip }))).longestDry,
  };
}

/** Classes de aridez da UNEP (1992) para o índice P/ET₀. */
export function aridityClass(ai: number): string {
  if (ai < 0.05) return 'Hiperárido';
  if (ai < 0.2) return 'Árido';
  if (ai < 0.5) return 'Semiárido';
  if (ai < 0.65) return 'Subúmido seco';
  return 'Úmido';
}

export type SeriesPoint = { key: string; label: string; date?: string; value: number | null };

/** Média (ou soma) mensal de um campo, para períodos longos. */
export function monthly(days: AgroDay[], f: AgroField | ((d: AgroDay) => number | null), how: 'mean' | 'sum', withYear: boolean): SeriesPoint[] {
  const get = typeof f === 'function' ? f : (d: AgroDay) => d[f];
  const map = new Map<string, { s: number; n: number }>();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    const v = get(d);
    const acc = map.get(key) ?? { s: 0, n: 0 };
    if (v !== null) {
      acc.s += v;
      acc.n++;
    }
    map.set(key, acc);
  }
  return [...map].map(([key, { s, n }]) => {
    const [y, m] = key.split('-');
    const name = MONTH_SHORT[Number(m) - 1];
    return { key, label: withYear ? `${name}/${y.slice(2)}` : name, value: n ? (how === 'mean' ? s / n : s) : null };
  });
}

/** P − ET₀ do dia; null se faltar uma das duas. */
export const dailyBalance = (d: AgroDay): number | null =>
  d.precip !== null && d.et0 !== null ? d.precip - d.et0 : null;

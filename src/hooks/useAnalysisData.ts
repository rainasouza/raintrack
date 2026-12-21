import { useEffect, useMemo, useState } from 'react';
import { fetchLongSeries } from '../api/longSeries';
import type { QueryMeta } from '../api/rain';
import type { City, DailyRain } from '../api/types';
import {
  annualIndices,
  BASE_START,
  computeNormals,
  monthlyTotals,
  wetDayPercentiles,
  type AnnualIndices,
  type MonthKey,
  type Normals,
} from '../domain/climatology';
import { addDays, todayIn } from '../domain/dates';

export type AnalysisData =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ok';
      days: DailyRain[];
      meta: QueryMeta;
      fromCache: boolean;
      totals: Map<MonthKey, number>;
      normals: Normals;
      percentiles: { p95: number; p99: number };
      annual: AnnualIndices[];
    };

/** Série ERA5 de 1991 até ontem + normais, percentis e índices anuais. */
export function useAnalysisData(city: City | null): AnalysisData {
  const [raw, setRaw] = useState<{ days: DailyRain[]; meta: QueryMeta; fromCache: boolean } | { error: string } | null>(null);

  useEffect(() => {
    setRaw(null);
    if (!city) return;
    const controller = new AbortController();
    const end = addDays(todayIn(city.timezone), -1);
    fetchLongSeries(city, `${BASE_START}-01-01`, end, controller.signal)
      .then((r) => !controller.signal.aborted && setRaw(r))
      .catch((e) => !controller.signal.aborted && setRaw({ error: e instanceof Error ? e.message : 'Erro desconhecido' }));
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city?.id]);

  return useMemo<AnalysisData>(() => {
    if (!city) return { status: 'idle' };
    if (!raw) return { status: 'loading' };
    if ('error' in raw) return { status: 'error', message: raw.error };
    const totals = monthlyTotals(raw.days);
    const normals = computeNormals(totals);
    const percentiles = wetDayPercentiles(raw.days);
    if (!normals || !percentiles) return { status: 'error', message: 'Série insuficiente para calcular a normal 1991–2020.' };
    const annual = annualIndices(raw.days, normals.rainySeason.months, percentiles.p95);
    return { status: 'ok', ...raw, totals, normals, percentiles, annual };
  }, [raw, city]);
}

import { useEffect, useState } from 'react';
import { fetchDailyRain, fetchLast24h, type QueryMeta } from '../api/rain';
import type { City, DailyRain, HourlyRain } from '../api/types';
import { todayIn } from '../domain/dates';
import type { ModelId } from '../domain/models';
import { periodKey, resolveRange, type DateRange, type Period } from '../domain/periods';

export type RainData =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'hourly'; hours: HourlyRain[]; meta: QueryMeta }
  | { status: 'daily'; days: DailyRain[]; range: DateRange; meta: QueryMeta };

export function useRainData(city: City | null, period: Period, model: ModelId): RainData {
  const [data, setData] = useState<RainData>({ status: 'idle' });
  const key = periodKey(period);

  useEffect(() => {
    if (!city) {
      setData({ status: 'idle' });
      return;
    }
    const controller = new AbortController();
    const fail = (e: unknown) => {
      if (controller.signal.aborted) return;
      setData({ status: 'error', message: e instanceof Error ? e.message : 'Erro desconhecido' });
    };
    setData({ status: 'loading' });

    if (period.kind === 'hours24') {
      fetchLast24h(city, controller.signal)
        .then((r) => !controller.signal.aborted && setData({ status: 'hourly', ...r }))
        .catch(fail);
    } else {
      const range = resolveRange(period, todayIn(city.timezone));
      if (range.start > range.end) {
        setData({ status: 'error', message: 'Ainda não há dados para este período.' });
        return;
      }
      fetchDailyRain(city, range.start, range.end, model, controller.signal)
        .then((r) => !controller.signal.aborted && setData({ status: 'daily', range, ...r }))
        .catch(fail);
    }
    return () => controller.abort();
    // `key` representa o período inteiro; o objeto muda de identidade a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city?.id, key, model]);

  return data;
}

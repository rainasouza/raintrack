import { useEffect, useState } from 'react';
import { fetchAgroDaily, type AgroDay } from '../api/agro';
import type { QueryMeta } from '../api/rain';
import type { City } from '../api/types';
import { todayIn } from '../domain/dates';
import type { ModelId } from '../domain/models';
import { periodKey, resolveRange, type DateRange, type Period } from '../domain/periods';

export type AgroData =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; days: AgroDay[]; range: DateRange; meta: QueryMeta };

export function useAgroData(city: City | null, period: Period, model: ModelId): AgroData {
  const [data, setData] = useState<AgroData>({ status: 'idle' });
  const key = periodKey(period);

  useEffect(() => {
    if (!city || period.kind === 'hours24') {
      setData({ status: 'idle' });
      return;
    }
    const range = resolveRange(period, todayIn(city.timezone));
    if (range.start > range.end) {
      setData({ status: 'error', message: 'Ainda não há dados para este período.' });
      return;
    }
    const controller = new AbortController();
    setData({ status: 'loading' });
    fetchAgroDaily(city, range.start, range.end, model, controller.signal)
      .then((r) => !controller.signal.aborted && setData({ status: 'ok', range, ...r }))
      .catch((e) => {
        if (!controller.signal.aborted) {
          setData({ status: 'error', message: e instanceof Error ? e.message : 'Erro desconhecido' });
        }
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city?.id, key, model]);

  return data;
}

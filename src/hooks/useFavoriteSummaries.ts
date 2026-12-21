import { useEffect, useState } from 'react';
import { fetchDailyRain } from '../api/rain';
import type { City } from '../api/types';
import { addDays, todayIn } from '../domain/dates';
import { computeDailyStats } from '../domain/stats';

export type FavoriteSummary = { total: number; rainyDays: number } | 'error';

/**
 * Chuva dos últimos 7 dias de cada cidade (modelo best_match, o único com os
 * dias recentes completos). Busca cada cidade uma vez e guarda o resultado.
 */
export function useFavoriteSummaries(cities: City[]): Record<number, FavoriteSummary> {
  const [summaries, setSummaries] = useState<Record<number, FavoriteSummary>>({});
  const ids = cities.map((c) => c.id).join(',');

  useEffect(() => {
    const controller = new AbortController();
    for (const city of cities) {
      if (summaries[city.id]) continue;
      const end = addDays(todayIn(city.timezone), -1);
      fetchDailyRain(city, addDays(end, -6), end, 'best_match', controller.signal)
        .then(({ days }) => {
          const s = computeDailyStats(days);
          setSummaries((prev) => ({ ...prev, [city.id]: { total: s.total, rainyDays: s.rainyDays } }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setSummaries((prev) => ({ ...prev, [city.id]: 'error' }));
        });
    }
    return () => controller.abort();
    // `ids` identifica a lista; o array muda de identidade a cada snapshot do Firestore.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  return summaries;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchDailyRain, type QueryMeta } from './rain';
import type { City, DailyRain } from './types';

const CACHE_PREFIX = 'raintrack:series:';
const CACHE_INDEX = 'raintrack:series:index';
/** Quantas cidades manter em cache (cada série de ~36 anos ocupa ~60 kB). */
const MAX_CACHED = 5;

type Cached = { start: string; end: string; values: (number | null)[]; meta: QueryMeta };

/**
 * Série diária longa (ERA5), com cache no aparelho por cidade + intervalo.
 * O ERA5 de dias passados não muda, então a mesma consulta pode ser reaproveitada.
 * Guardamos só os valores (as datas são consecutivas a partir de `start`).
 */
export async function fetchLongSeries(
  city: City,
  start: string,
  end: string,
  signal?: AbortSignal,
): Promise<{ days: DailyRain[]; meta: QueryMeta; fromCache: boolean }> {
  const key = `${CACHE_PREFIX}${city.id}:${start}:${end}:era5`;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw) {
      const c: Cached = JSON.parse(raw);
      return { days: expand(c), meta: c.meta, fromCache: true };
    }
  } catch {
    // cache corrompido ou indisponível: busca de novo
  }

  const { days, meta } = await fetchDailyRain(city, start, end, 'era5', signal);
  const cached: Cached = { start, end, values: days.map((d) => d.mm), meta };
  remember(key, cached).catch(() => {});
  return { days, meta, fromCache: false };
}

function expand(c: Cached): DailyRain[] {
  const [y, m, d] = c.start.split('-').map(Number);
  const t0 = Date.UTC(y, m - 1, d);
  return c.values.map((mm, i) => ({ date: new Date(t0 + i * 86_400_000).toISOString().slice(0, 10), mm }));
}

async function remember(key: string, value: Cached) {
  const index: string[] = JSON.parse((await AsyncStorage.getItem(CACHE_INDEX)) ?? '[]');
  const next = [key, ...index.filter((k) => k !== key)];
  const evicted = next.slice(MAX_CACHED);
  await AsyncStorage.setItem(key, JSON.stringify(value));
  await AsyncStorage.setItem(CACHE_INDEX, JSON.stringify(next.slice(0, MAX_CACHED)));
  if (evicted.length) await AsyncStorage.multiRemove(evicted);
}

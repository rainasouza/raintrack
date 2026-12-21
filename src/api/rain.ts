import type { ModelId } from '../domain/models';
import type { City, DailyRain, HourlyRain } from './types';

const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

/** Metadados de reprodutibilidade de uma consulta. */
export type QueryMeta = {
  /** URL exata chamada: permite que qualquer pessoa reproduza a consulta. */
  requestUrl: string;
  /** Centro da célula de grade realmente usada (pode estar a alguns km da cidade). */
  gridLatitude: number;
  gridLongitude: number;
  elevation: number;
  timezone: string;
  model: ModelId;
  /** Momento da consulta (ISO, UTC). */
  retrievedAt: string;
};

export type BaseResponse = { latitude: number; longitude: number; elevation: number; timezone: string };

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    // A Open-Meteo explica o erro no corpo: {"error":true,"reason":"..."}
    const body = await response.json().catch(() => null);
    throw new Error(body?.reason ?? `HTTP ${response.status}`);
  }
  return response.json();
}

export function buildMeta(url: string, r: BaseResponse, model: ModelId): QueryMeta {
  return {
    requestUrl: url,
    gridLatitude: r.latitude,
    gridLongitude: r.longitude,
    elevation: r.elevation,
    timezone: r.timezone,
    model,
    retrievedAt: new Date().toISOString(),
  };
}

/**
 * Chuva diária entre duas datas (inclusive), pelo endpoint histórico.
 * Cobre de 1940 até ontem (depende do modelo), para 7 dias, um mês, um ano ou um intervalo qualquer.
 */
export async function fetchDailyRain(
  city: City,
  start: string,
  end: string,
  model: ModelId,
  signal?: AbortSignal,
): Promise<{ days: DailyRain[]; meta: QueryMeta }> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    start_date: start,
    end_date: end,
    daily: 'precipitation_sum',
    timezone: city.timezone || 'auto',
    models: model,
  });
  const url = `${ARCHIVE_URL}?${params}`;
  const data = await getJson<BaseResponse & { daily: { time: string[]; precipitation_sum: (number | null)[] } }>(
    url,
    signal,
  );
  return {
    days: data.daily.time.map((date, i) => ({ date, mm: data.daily.precipitation_sum[i] })),
    meta: buildMeta(url, data, model),
  };
}

/**
 * Chuva hora a hora das últimas 24 horas. Usa o endpoint de previsão (modelo
 * best_match), pois as reanálises têm dias de atraso.
 */
export async function fetchLast24h(
  city: City,
  signal?: AbortSignal,
): Promise<{ hours: HourlyRain[]; meta: QueryMeta }> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    hourly: 'precipitation',
    past_hours: '24',
    forecast_hours: '0',
    timezone: city.timezone || 'auto',
  });
  const url = `${FORECAST_URL}?${params}`;
  const data = await getJson<BaseResponse & { hourly: { time: string[]; precipitation: (number | null)[] } }>(
    url,
    signal,
  );
  return {
    hours: data.hourly.time.map((time, i) => ({ time, mm: data.hourly.precipitation[i] })),
    meta: buildMeta(url, data, 'best_match'),
  };
}

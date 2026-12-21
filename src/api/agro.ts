import type { ModelId } from '../domain/models';
import { buildMeta, getJson, type BaseResponse, type QueryMeta } from './rain';
import type { City } from './types';

const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';

/** Variáveis diárias pedidas à API (nome Open-Meteo -> campo do app). */
const VARIABLES = {
  temperature_2m_max: 'tmax',
  temperature_2m_min: 'tmin',
  temperature_2m_mean: 'tmean',
  relative_humidity_2m_mean: 'rhMean',
  relative_humidity_2m_min: 'rhMin',
  wind_speed_10m_mean: 'windMean',
  wind_speed_10m_max: 'windMax',
  shortwave_radiation_sum: 'radiation',
  et0_fao_evapotranspiration: 'et0',
  precipitation_sum: 'precip',
  soil_moisture_0_to_7cm_mean: 'soil0_7',
  soil_moisture_7_to_28cm_mean: 'soil7_28',
  soil_moisture_28_to_100cm_mean: 'soil28_100',
  soil_moisture_100_to_255cm_mean: 'soil100_255',
  soil_temperature_0_to_7cm_mean: 'soilTemp',
} as const;

type ApiVar = keyof typeof VARIABLES;
export type AgroField = (typeof VARIABLES)[ApiVar];

/** Um dia de observações. Unidades: °C, %, km/h (a 10 m), MJ/m², mm, m³/m³. */
export type AgroDay = { date: string } & Record<AgroField, number | null>;

export const AGRO_UNITS: Record<AgroField, string> = {
  tmax: '°C',
  tmin: '°C',
  tmean: '°C',
  rhMean: '%',
  rhMin: '%',
  windMean: 'km/h',
  windMax: 'km/h',
  radiation: 'MJ/m²',
  et0: 'mm',
  precip: 'mm',
  soil0_7: 'm³/m³',
  soil7_28: 'm³/m³',
  soil28_100: 'm³/m³',
  soil100_255: 'm³/m³',
  soilTemp: '°C',
};

export async function fetchAgroDaily(
  city: City,
  start: string,
  end: string,
  model: ModelId,
  signal?: AbortSignal,
): Promise<{ days: AgroDay[]; meta: QueryMeta }> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    start_date: start,
    end_date: end,
    daily: Object.keys(VARIABLES).join(','),
    timezone: city.timezone || 'auto',
    models: model,
  });
  const url = `${ARCHIVE_URL}?${params}`;
  const data = await getJson<BaseResponse & { daily: { time: string[] } & Record<ApiVar, (number | null)[]> }>(
    url,
    signal,
  );

  const days = data.daily.time.map((date, i) => {
    const day = { date } as AgroDay;
    for (const [apiName, field] of Object.entries(VARIABLES) as [ApiVar, AgroField][]) {
      day[field] = data.daily[apiName]?.[i] ?? null;
    }
    return day;
  });
  return { days, meta: buildMeta(url, data, model) };
}

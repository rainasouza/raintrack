import type { City } from './types';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

type GeocodingResponse = {
  // A API omite `results` quando nada é encontrado.
  results?: City[];
};

export async function searchCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const params = new URLSearchParams({
    name: query.trim(),
    count: '10',
    language: 'pt',
    countryCode: 'BR',
    format: 'json',
  });

  const response = await fetch(`${GEOCODING_URL}?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Falha ao buscar cidades (HTTP ${response.status})`);
  }

  const data: GeocodingResponse = await response.json();
  return data.results ?? [];
}

/** Encontra o município pelo nome e estado (ex.: "Patos", "Paraíba"); null se não achar. */
export async function resolveCity(name: string, state: string, signal?: AbortSignal): Promise<City | null> {
  const results = await searchCities(name, signal);
  const norm = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const candidates = results.filter(
    (c) => c.admin1 === state && norm(c.name) === norm(name) && (c.feature_code ?? 'PPL').startsWith('PPL'),
  );
  // Entre homônimos no mesmo estado, fica o mais populoso (a sede do município).
  candidates.sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
  return candidates[0] ?? null;
}

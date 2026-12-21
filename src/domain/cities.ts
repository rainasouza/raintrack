import type { City } from '../api/types';

/** Rótulo exibido na lista: "Campina Grande, Paraíba". */
export function cityLabel(city: City): string {
  return city.admin1 ? `${city.name}, ${city.admin1}` : city.name;
}

/**
 * Ordena os resultados da busca para que a cidade que o usuário provavelmente
 * quer apareça primeiro. Ex.: "Campina Grande" devolve PB, AP e MG.
 */
export function rankCities(results: City[], query: string): City[] {
  const q = normalize(query);
  return results
    .filter(isPopulatedPlace)
    .sort(
      (a, b) =>
        matchScore(b, q) - matchScore(a, q) ||
        capitalScore(b) - capitalScore(a) ||
        (b.population ?? 0) - (a.population ?? 0),
    );
}

/** Descarta aeroportos, rios, bairros etc.: só códigos PPL* são localidades habitadas. */
function isPopulatedPlace(city: City): boolean {
  return !city.feature_code || city.feature_code.startsWith('PPL');
}

/** "São Paulo " -> "sao paulo": ignora acentos, caixa e espaços nas pontas. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** 2 = nome idêntico à busca, 1 = começa com a busca, 0 = outro tipo de correspondência. */
function matchScore(city: City, normalizedQuery: string): number {
  const name = normalize(city.name);
  if (name === normalizedQuery) return 2;
  if (name.startsWith(normalizedQuery)) return 1;
  return 0;
}

/**
 * Só capitais ganham prioridade. Códigos mais finos (PPLA2 etc.) são inconsistentes
 * no GeoNames, então o desempate seguinte fica com a população.
 */
function capitalScore(city: City): number {
  if (city.feature_code === 'PPLC') return 2;
  if (city.feature_code === 'PPLA') return 1;
  return 0;
}

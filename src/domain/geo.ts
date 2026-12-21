import type { QueryMeta } from '../api/rain';
import type { ModelId } from './models';

/** Distância em km entre dois pontos (fórmula de haversine). */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Espaçamento da grade de cada modelo, em graus. IFS usa grade gaussiana (~9 km): aproximação. */
const GRID_DEG: Record<ModelId, { deg: number; approx: boolean; label: string }> = {
  era5: { deg: 0.25, approx: false, label: '0,25° (~28 km)' },
  era5_land: { deg: 0.1, approx: false, label: '0,1° (~11 km)' },
  ecmwf_ifs: { deg: 0.08, approx: true, label: '~9 km' },
  best_match: { deg: 0.08, approx: true, label: '~9 km (IFS) ou 0,25° (ERA5, antes de 2017)' },
};

export type GridCell = {
  lat: number;
  lon: number;
  /** Metade do lado da célula, em graus. */
  half: number;
  approx: boolean;
  label: string;
  /** Distância do centro da célula ao ponto pedido (centro do município). */
  distanceKm: number;
};

export function gridCellFor(meta: QueryMeta, requestedLat: number, requestedLon: number): GridCell {
  const g = GRID_DEG[meta.model];
  return {
    lat: meta.gridLatitude,
    lon: meta.gridLongitude,
    half: g.deg / 2,
    approx: g.approx,
    label: g.label,
    distanceKm: haversineKm(requestedLat, requestedLon, meta.gridLatitude, meta.gridLongitude),
  };
}

/**
 * Municípios do semiárido sugeridos nas telas iniciais (nome + estado como a busca os devolve).
 * lat/lon servem só para o mapa; ao tocar, o município é resolvido pela busca.
 */
export const SEMIARID_SUGGESTIONS: { name: string; state: string; uf: string; lat: number; lon: number }[] = [
  { name: 'Campina Grande', state: 'Paraíba', uf: 'PB', lat: -7.231, lon: -35.881 },
  { name: 'Patos', state: 'Paraíba', uf: 'PB', lat: -7.024, lon: -37.28 },
  { name: 'Sousa', state: 'Paraíba', uf: 'PB', lat: -6.759, lon: -38.228 },
  { name: 'Monteiro', state: 'Paraíba', uf: 'PB', lat: -7.889, lon: -37.12 },
  { name: 'Serra Talhada', state: 'Pernambuco', uf: 'PE', lat: -7.992, lon: -38.298 },
  { name: 'Petrolina', state: 'Pernambuco', uf: 'PE', lat: -9.399, lon: -40.501 },
  { name: 'Juazeiro', state: 'Bahia', uf: 'BA', lat: -9.412, lon: -40.499 },
  { name: 'Mossoró', state: 'Rio Grande do Norte', uf: 'RN', lat: -5.188, lon: -37.344 },
  { name: 'Caicó', state: 'Rio Grande do Norte', uf: 'RN', lat: -6.458, lon: -37.098 },
  { name: 'Quixadá', state: 'Ceará', uf: 'CE', lat: -4.971, lon: -39.015 },
];

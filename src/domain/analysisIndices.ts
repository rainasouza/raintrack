import type { AnnualIndices } from './climatology';

export type IndexId = 'total' | 'season' | 'wetDays' | 'r20' | 'rx1day' | 'cdd' | 'sdii' | 'r95p';

/** Índices anuais exibidos na aba Análise, com unidade e explicação curta. */
export const INDICES: { id: IndexId; label: string; title: string; unit: string; digits: number; how: string }[] = [
  { id: 'total', label: 'Total anual', title: 'Precipitação total do ano', unit: 'mm', digits: 0, how: 'Soma de toda a chuva do ano (PRCPTOT inclui só dias ≥ 1 mm; aqui são todos os dias).' },
  { id: 'season', label: 'Quadra chuvosa', title: 'Chuva na quadra chuvosa', unit: 'mm', digits: 0, how: 'Soma dos 4 meses consecutivos mais chuvosos da normal 1991–2020.' },
  { id: 'wetDays', label: 'Dias de chuva', title: 'Dias com chuva ≥ 1 mm', unit: 'dias', digits: 0, how: 'Quantos dias do ano tiveram chuva relevante.' },
  { id: 'r20', label: 'R20mm', title: 'Dias com chuva ≥ 20 mm (R20mm)', unit: 'dias', digits: 0, how: 'Dias de chuva forte (índice ETCCDI).' },
  { id: 'rx1day', label: 'Rx1day', title: 'Maior chuva em um dia (Rx1day)', unit: 'mm', digits: 1, how: 'O dia mais chuvoso de cada ano.' },
  { id: 'cdd', label: 'Maior veranico', title: 'Maior sequência de dias secos (CDD)', unit: 'dias', digits: 0, how: 'Dias consecutivos com chuva < 1 mm, dentro do ano.' },
  { id: 'sdii', label: 'Intensidade', title: 'Intensidade média nos dias chuvosos (SDII)', unit: 'mm/dia', digits: 1, how: 'Chuva total dos dias ≥ 1 mm dividida pelo número desses dias.' },
  { id: 'r95p', label: 'R95p', title: 'Chuva em dias muito chuvosos (R95p)', unit: 'mm', digits: 0, how: 'Soma da chuva nos dias acima do percentil 95 dos dias chuvosos de 1991–2020.' },
];

export function indexValue(a: AnnualIndices, id: IndexId): number | null {
  return a[id];
}

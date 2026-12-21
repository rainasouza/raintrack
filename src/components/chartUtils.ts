/** Escala "redonda" para o eixo Y: 0, 2, 4… / 0, 5, 10… / 0, 20, 40… */
export function niceScale(maxValue: number, minValue = 0, targetTicks = 4): { min: number; max: number; ticks: number[] } {
  const span = Math.max(maxValue - minValue, 1e-9);
  const raw = span / targetTicks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const min = Math.floor(minValue / step) * step;
  const max = Math.max(Math.ceil(maxValue / step) * step, min + step);
  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(Number(v.toFixed(6)));
  return { min, max, ticks };
}

export function formatNumber(v: number, digits: number): string {
  return v.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Rótulo do eixo X para séries diárias: "20/nov" no 1º dia e quando o mês vira, senão só o dia. */
export function dayAxisLabel(iso: string, previousIso?: string): string {
  const day = iso.slice(8, 10);
  const monthChanged = !previousIso || previousIso.slice(5, 7) !== iso.slice(5, 7);
  return monthChanged ? `${day}/${MONTHS[Number(iso.slice(5, 7)) - 1]}` : day;
}

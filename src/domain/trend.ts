/**
 * Teste de tendência de Mann-Kendall (com correção de empates) e declive de Sen.
 * Referências: Mann (1945); Kendall (1975); Sen (1968).
 * Não corrige autocorrelação serial (pré-branqueamento); séries anuais de chuva
 * costumam ter autocorrelação fraca, mas isso é informado ao usuário.
 */

export type MannKendall = {
  n: number;
  /** Estatística S = Σ sign(xj − xi), i < j. */
  s: number;
  varS: number;
  z: number;
  /** p-valor bilateral (aproximação normal). */
  p: number;
  /** τ de Kendall = S / [n(n−1)/2]. */
  tau: number;
};

/** Função de distribuição normal padrão Φ(z) (erf de Abramowitz & Stegun 7.1.26, erro < 1,5e-7). */
export function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf =
    1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

export function mannKendall(values: number[]): MannKendall | null {
  const n = values.length;
  if (n < 4) return null;
  let s = 0;
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) s += Math.sign(values[j] - values[i]);
  }
  // Correção de empates: Σ t(t−1)(2t+5) para cada grupo de valores iguais.
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let ties = 0;
  for (const t of counts.values()) if (t > 1) ties += t * (t - 1) * (2 * t + 5);
  const varS = (n * (n - 1) * (2 * n + 5) - ties) / 18;
  const z = varS === 0 ? 0 : s > 0 ? (s - 1) / Math.sqrt(varS) : s < 0 ? (s + 1) / Math.sqrt(varS) : 0;
  const p = 2 * (1 - normalCdf(Math.abs(z)));
  return { n, s, varS, z, p, tau: s / ((n * (n - 1)) / 2) };
}

/** Declive de Sen: mediana de (yj − yi)/(xj − xi). Unidade de y por unidade de x. */
export function senSlope(xs: number[], ys: number[]): number | null {
  const slopes: number[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      if (xs[j] !== xs[i]) slopes.push((ys[j] - ys[i]) / (xs[j] - xs[i]));
    }
  }
  if (!slopes.length) return null;
  slopes.sort((a, b) => a - b);
  const m = slopes.length;
  return m % 2 ? slopes[(m - 1) / 2] : (slopes[m / 2 - 1] + slopes[m / 2]) / 2;
}

export type TrendResult = MannKendall & {
  /** Declive de Sen por década. */
  slopePerDecade: number | null;
  significant: boolean;
  direction: 'aumento' | 'redução' | 'sem tendência';
};

/** MK + Sen sobre uma série anual {ano, valor}; significância a α = 0,05. */
export function trendOf(series: { year: number; value: number }[], alpha = 0.05): TrendResult | null {
  const mk = mannKendall(series.map((p) => p.value));
  if (!mk) return null;
  const slope = senSlope(
    series.map((p) => p.year),
    series.map((p) => p.value),
  );
  const significant = mk.p < alpha;
  return {
    ...mk,
    slopePerDecade: slope === null ? null : slope * 10,
    significant,
    direction: !significant ? 'sem tendência' : mk.s > 0 ? 'aumento' : 'redução',
  };
}

/** Percentil com interpolação linear (método 7 do R / padrão do NumPy). */
export function percentile(values: number[], q: number): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const h = (s.length - 1) * q;
  const lo = Math.floor(h);
  return s[lo] + (h - lo) * ((s[Math.min(lo + 1, s.length - 1)] ?? s[lo]) - s[lo]);
}

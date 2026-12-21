export type City = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  /** Estado (ex.: "Paraíba"). Pode faltar em localidades pequenas. */
  admin1?: string;
  /** Município ao qual a localidade pertence. */
  admin2?: string;
  population?: number;
  timezone: string;
  /** Código GeoNames: PPLC = capital, PPLA = capital estadual, PPL = cidade comum... */
  feature_code?: string;
};

export type DailyRain = {
  /** Data no formato ISO, ex.: "2026-12-19" */
  date: string;
  /** Precipitação em mm; null quando a API não tem o dado. */
  mm: number | null;
};

export type HourlyRain = {
  /** Data e hora local da cidade, ex.: "2026-12-20T14:00" */
  time: string;
  mm: number | null;
};

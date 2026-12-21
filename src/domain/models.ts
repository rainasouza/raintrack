/**
 * Modelos de reanálise/análise do endpoint histórico da Open-Meteo.
 * Referências conforme https://open-meteo.com/en/docs/historical-weather-api
 */
export type ModelId = 'best_match' | 'ecmwf_ifs' | 'era5' | 'era5_land';

export type ModelInfo = {
  id: ModelId;
  name: string;
  resolution: string;
  coverage: string;
  /** Observação metodológica exibida ao pesquisador. */
  note: string;
  /** Referências bibliográficas dos dados de origem. */
  citations: string[];
};

export const OPEN_METEO_CITATION =
  'Zippenfenig, P. (2023). Open-Meteo.com Weather API [Computer software]. Zenodo. https://doi.org/10.5281/ZENODO.7970649';

const ERA5_CITATION =
  'Hersbach, H., Bell, B., Berrisford, P., Biavati, G., Horányi, A., Muñoz Sabater, J., Nicolas, J., Peubey, C., Radu, R., Rozum, I., Schepers, D., Simmons, A., Soci, C., Dee, D., Thépaut, J-N. (2023). ERA5 hourly data on single levels from 1940 to present [Data set]. ECMWF. https://doi.org/10.24381/cds.adbb2d47';

const ERA5_LAND_CITATION =
  'Muñoz Sabater, J. (2019). ERA5-Land hourly data from 2001 to present [Data set]. ECMWF. https://doi.org/10.24381/CDS.E2161BAC';

export const LICENSE_TEXT =
  'Dados sob licença CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Weather data by Open-Meteo.com. Generated using Copernicus Climate Change Service information.';

export const MODELS: ModelInfo[] = [
  {
    id: 'best_match',
    name: 'Best match (padrão)',
    resolution: '9–25 km',
    coverage: '1940 até ontem',
    note: 'Combina ECMWF IFS (desde 2017), ERA5 e ERA5-Land. Dados recentes completos, mas a série mistura modelos: cuidado com análises de tendência de longo prazo.',
    citations: [ERA5_CITATION, ERA5_LAND_CITATION],
  },
  {
    id: 'ecmwf_ifs',
    name: 'ECMWF IFS',
    resolution: '9 km',
    coverage: '2017 até ontem',
    note: 'Maior resolução e sem atraso. Série curta (desde 2017).',
    citations: [],
  },
  {
    id: 'era5',
    name: 'ERA5',
    resolution: '25 km (0,25°)',
    coverage: '1940 até ~5 dias atrás',
    note: 'Série homogênea mais longa: indicada para climatologia e tendências. Últimos ~5 dias ficam sem dado.',
    citations: [ERA5_CITATION],
  },
  {
    id: 'era5_land',
    name: 'ERA5-Land',
    resolution: '10 km (0,1°)',
    coverage: '1950 até ~5 dias atrás',
    note: 'Reanálise de superfície em maior resolução que o ERA5. Últimos dias ficam sem dado.',
    citations: [ERA5_LAND_CITATION],
  },
];

export function modelInfo(id: ModelId): ModelInfo {
  return MODELS.find((m) => m.id === id) ?? MODELS[0];
}

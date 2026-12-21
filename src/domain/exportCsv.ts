import type { QueryMeta } from '../api/rain';
import { AGRO_UNITS, type AgroDay, type AgroField } from '../api/agro';
import type { City, DailyRain, HourlyRain } from '../api/types';
import { aridityClass, HEAT_STRESS_C, rootZoneWater, type AgroStats } from './agro';
import { INDICES } from './analysisIndices';
import { BASE_END, BASE_START, seasonLabel, type AnnualIndices, type Normals } from './climatology';
import { MONTH_SHORT } from './dates';
import { trendOf } from './trend';
import { modelInfo, LICENSE_TEXT, OPEN_METEO_CITATION } from './models';
import { RAIN_THRESHOLD_MM, type DailyStats, type HourlyStats } from './stats';

/**
 * CSV "tidy": cabeçalho de metadados em linhas iniciadas por "#", depois uma linha por observação.
 * Separador vírgula e ponto decimal (padrão de R, Python e planilhas em inglês).
 *   R:      read.csv("arquivo.csv", comment.char = "#")
 *   pandas: pd.read_csv("arquivo.csv", comment="#")
 */
type Common = { city: City; meta: QueryMeta; periodLabel: string };

function field(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const PRECIP_VARIABLE = 'precipitation_sum (mm) = chuva + aguaceiros + neve em equivalente de água';

function metadataLines(
  { city, meta, periodLabel }: Common,
  extra: [string, string | number][],
  variable = PRECIP_VARIABLE,
): string[] {
  const model = modelInfo(meta.model);
  const rows: [string, string | number][] = [
    ['aplicativo', 'RainTrack'],
    ['municipio', city.name],
    ['estado', city.admin1 ?? ''],
    ['geonames_id', city.id],
    ['latitude_solicitada', city.latitude],
    ['longitude_solicitada', city.longitude],
    ['latitude_celula_grade', meta.gridLatitude],
    ['longitude_celula_grade', meta.gridLongitude],
    ['elevacao_m', meta.elevation],
    ['fuso_horario', meta.timezone],
    ['periodo', periodLabel],
    ['modelo', `${meta.model} (${model.name}, ${model.resolution})`],
    ['variavel', variable],
    ['limiar_dia_chuvoso_mm', RAIN_THRESHOLD_MM],
    ...extra,
    ['consultado_em_utc', meta.retrievedAt],
    ['url_da_consulta', meta.requestUrl],
    ['fonte', OPEN_METEO_CITATION],
    ...model.citations.map((c): [string, string] => ['fonte_dados', c]),
    ['licenca', LICENSE_TEXT],
    ['aviso', 'Valores estimados por reanálise/modelo numérico; não equivalem à medição de pluviômetro local.'],
  ];
  return rows.map(([k, v]) => `# ${k}: ${v}`);
}

const fmt = (n: number, digits = 1) => n.toFixed(digits);

export function dailyCsv(common: Common, days: DailyRain[], stats: DailyStats): string {
  const extra: [string, string | number][] = [
    ['total_mm', fmt(stats.total)],
    ['media_diaria_mm', fmt(stats.dailyAverage, 2)],
    ['dias_com_dado', stats.daysWithData],
    ['dias_com_chuva', stats.rainyDays],
    ...(stats.daily
      ? ([
          ['chuva_diaria_media_mm', fmt(stats.daily.mean, 2)],
          ['chuva_diaria_mediana_mm', fmt(stats.daily.median, 2)],
          ['chuva_diaria_desvio_padrao_mm', `${fmt(stats.daily.std, 2)} (amostral, n-1; n=${stats.daily.n})`],
          ['chuva_diaria_cv_pct', stats.daily.cv === null ? '' : fmt(stats.daily.cv, 0)],
        ] as [string, string][])
      : []),
    ['intensidade_media_sdii_mm', stats.sdii === null ? '' : `${fmt(stats.sdii, 2)} (média nos dias >= ${RAIN_THRESHOLD_MM} mm)`],
    ['dia_mais_chuvoso', stats.wettest ? `${stats.wettest.date} (${fmt(stats.wettest.mm ?? 0)} mm)` : 'nenhum'],
    [
      'maior_sequencia_seca',
      stats.longestDry ? `${stats.longestDry.length} dias (${stats.longestDry.start} a ${stats.longestDry.end})` : '0',
    ],
  ];
  const lines = [
    ...metadataLines(common, extra),
    'data,precipitacao_mm,dia_chuvoso',
    ...days.map((d) =>
      [d.date, d.mm === null ? '' : fmt(d.mm), d.mm === null ? '' : d.mm >= RAIN_THRESHOLD_MM ? 1 : 0]
        .map(field)
        .join(','),
    ),
  ];
  return lines.join('\n') + '\n';
}

export function hourlyCsv(common: Common, hours: HourlyRain[], stats: HourlyStats): string {
  const extra: [string, string | number][] = [
    ['total_mm', fmt(stats.total)],
    ['horas_com_chuva', stats.rainyHours],
    ['hora_mais_chuvosa', stats.wettest ? `${stats.wettest.time} (${fmt(stats.wettest.mm ?? 0)} mm)` : 'nenhuma'],
  ];
  const lines = [
    ...metadataLines(common, extra),
    'data_hora_local,precipitacao_mm',
    ...hours.map((h) => [h.time, h.mm === null ? '' : fmt(h.mm)].map(field).join(',')),
  ];
  return lines.join('\n') + '\n';
}

/** "Campina Grande" + período -> "raintrack_campina-grande_2026-11-01_2026-11-30.csv" */
export function csvFileName(city: City, suffix: string): string {
  const slug = city.name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `raintrack_${slug}_${suffix}.csv`;
}

/** Colunas do CSV agrícola: nome no arquivo -> campo do app. */
const AGRO_COLUMNS: [string, AgroField][] = [
  ['tmax_c', 'tmax'],
  ['tmin_c', 'tmin'],
  ['tmed_c', 'tmean'],
  ['ur_media_pct', 'rhMean'],
  ['ur_min_pct', 'rhMin'],
  ['vento_medio_kmh_10m', 'windMean'],
  ['vento_max_kmh_10m', 'windMax'],
  ['radiacao_mj_m2', 'radiation'],
  ['et0_fao_mm', 'et0'],
  ['precipitacao_mm', 'precip'],
  ['umidade_solo_0_7cm_m3m3', 'soil0_7'],
  ['umidade_solo_7_28cm_m3m3', 'soil7_28'],
  ['umidade_solo_28_100cm_m3m3', 'soil28_100'],
  ['umidade_solo_100_255cm_m3m3', 'soil100_255'],
  ['temp_solo_0_7cm_c', 'soilTemp'],
];

export function agroCsv(common: Common, days: AgroDay[], stats: AgroStats, baseTemp: number): string {
  const opt = (v: number | null, d = 1) => (v === null ? '' : v.toFixed(d));
  const extra: [string, string | number][] = [
    ['precipitacao_total_mm', fmt(stats.precipSum)],
    ['et0_total_mm', fmt(stats.et0Sum)],
    ['balanco_hidrico_mm', `${fmt(stats.balance)} (P - ET0, ${stats.balanceDays} dias com as duas variáveis)`],
    ['dias_com_deficit', `${stats.deficitDays} de ${stats.balanceDays}`],
    [
      'indice_aridez_P_ET0',
      stats.aridityIndex === null ? '' : `${stats.aridityIndex.toFixed(3)} (${aridityClass(stats.aridityIndex)}, UNEP 1992)`,
    ],
    ['graus_dia', `${fmt(stats.gdd, 0)} (Tbase ${baseTemp} °C, método (Tmax+Tmin)/2)`],
    [`dias_tmax_ge_${HEAT_STRESS_C}c`, stats.heatDays],
    ['et0_metodo', 'FAO-56 Penman-Monteith (calculada pela Open-Meteo)'],
    ['agua_solo_metodo', 'soma de umidade volumetrica x espessura das camadas 0-7 (70 mm), 7-28 (210 mm) e 28-100 cm (720 mm)'],
    ['unidades', Object.entries(AGRO_UNITS).map(([k, u]) => `${k}=${u}`).join('; ')],
  ];
  const header = ['data', ...AGRO_COLUMNS.map(([name]) => name), 'balanco_p_menos_et0_mm', 'agua_solo_0_100cm_mm'].join(',');
  const rows = days.map((d) => {
    const b = d.precip !== null && d.et0 !== null ? d.precip - d.et0 : null;
    return [d.date, ...AGRO_COLUMNS.map(([, f]) => opt(d[f], f.startsWith('soil') && f !== 'soilTemp' ? 3 : f === 'radiation' ? 2 : 1)), opt(b), opt(rootZoneWater(d))]
      .map(field)
      .join(',');
  });
  const lines = [
    ...metadataLines(common, extra, 'variáveis meteorológicas diárias (ver colunas e unidades)'),
    header,
    ...rows,
  ];
  return lines.join('\n') + '\n';
}

/** CSV da aba Análise: uma linha por ano com os índices; normais e tendências no cabeçalho. */
export function analysisCsv(
  common: Common,
  annual: AnnualIndices[],
  normals: Normals,
  percentiles: { p95: number; p99: number },
): string {
  const extra: [string, string | number][] = [
    ['periodo_de_referencia', `${BASE_START}-${BASE_END} (normal climatologica, OMM)`],
    ['normal_anual_mm', fmt(normals.annualMean, 1)],
    ...normals.months.map((m): [string, string] => [
      `normal_${MONTH_SHORT[m.month - 1].toLowerCase()}_mm`,
      `${fmt(m.mean, 1)} (mediana ${fmt(m.median, 1)}; P20 ${fmt(m.p20, 1)}; P80 ${fmt(m.p80, 1)}; n=${m.n})`,
    ]),
    [
      'quadra_chuvosa',
      `${seasonLabel(normals.rainySeason.months)}: ${fmt(normals.rainySeason.mean, 1)} mm (${fmt(normals.rainySeason.shareOfYear * 100, 0)}% do ano)`,
    ],
    ['p95_dias_chuvosos_base_mm', fmt(percentiles.p95, 2)],
    ['p99_dias_chuvosos_base_mm', fmt(percentiles.p99, 2)],
    ['anos_completos', `${annual[0]?.year ?? ''}-${annual[annual.length - 1]?.year ?? ''} (cobertura >= 95% dos dias)`],
    ...INDICES.map((ix): [string, string] => {
      const t = trendOf(annual.filter((a) => a[ix.id] !== null).map((a) => ({ year: a.year, value: a[ix.id] as number })));
      return [
        `tendencia_${ix.id}`,
        t
          ? `tau=${t.tau.toFixed(3)}; Z=${t.z.toFixed(3)}; p=${t.p.toFixed(4)}; Sen=${t.slopePerDecade?.toFixed(3)} ${ix.unit}/decada; ${t.direction}`
          : 'serie curta',
      ];
    }),
    ['metodo_tendencia', 'Mann-Kendall bilateral (alfa=0,05) com correcao de empates, sem pre-branqueamento; declive de Sen'],
  ];
  const header = [
    'ano',
    'total_mm',
    'quadra_chuvosa_mm',
    'dias_chuva_ge1mm',
    'r10mm_dias',
    'r20mm_dias',
    'rx1day_mm',
    'rx1day_data',
    'rx5day_mm',
    'cdd_dias',
    'cwd_dias',
    'sdii_mm_dia',
    'r95p_mm',
  ].join(',');
  const rows = annual.map((a) =>
    [a.year, fmt(a.total), a.season === null ? '' : fmt(a.season), a.wetDays, a.r10, a.r20, fmt(a.rx1day), a.rx1date, fmt(a.rx5day), a.cdd, a.cwd, fmt(a.sdii, 2), fmt(a.r95p)]
      .map(field)
      .join(','),
  );
  const lines = [
    ...metadataLines(common, extra, 'precipitation_sum (mm/dia), serie ERA5; indices anuais ETCCDI'),
    header,
    ...rows,
  ];
  return lines.join('\n') + '\n';
}

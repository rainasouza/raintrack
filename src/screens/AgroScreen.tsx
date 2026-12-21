import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AgroDay, AgroField } from '../api/agro';
import { BarChart, type Bar } from '../components/BarChart';
import { dayAxisLabel } from '../components/chartUtils';
import { SoilCard } from '../components/SoilCard';
import { CitySearch } from '../components/CitySearch';
import { ExportButton } from '../components/ExportButton';
import { HomeEmptyState } from '../components/HomeEmptyState';
import { CityMapCard } from '../components/map/CityMapCard';
import { PageContainer } from '../components/PageContainer';
import { PeriodSelector } from '../components/PeriodSelector';
import { SourceCard } from '../components/SourceCard';
import { StatsGrid, type Stat } from '../components/StatsGrid';
import { TempRangeChart } from '../components/TempRangeChart';
import {
  aridityClass,
  computeAgroStats,
  dailyBalance,
  DEFAULT_BASE_TEMP_C,
  HEAT_STRESS_C,
  monthly,
  rootZoneWater,
  soilSummary,
  type SeriesPoint,
} from '../domain/agro';
import { cityLabel } from '../domain/cities';
import { daysInclusive, formatBr, MONTH_NAMES, todayIn } from '../domain/dates';
import { agroCsv, csvFileName } from '../domain/exportCsv';
import { MAX_DAILY_BARS, periodLabel, type Period } from '../domain/periods';
import { shortDateLabel, weekdayLabel } from '../domain/rain';
import { useAgroData } from '../hooks/useAgroData';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { useFavorites } from '../hooks/useFavorites';
import { useResearchSettings } from '../state/ResearchSettingsContext';
import { useSelectedCity } from '../state/SelectedCityContext';
import { FadeIn } from '../components/motion/FadeIn';
import { PressableScale } from '../components/motion/PressableScale';
import { ResultsSkeleton } from '../components/motion/Skeleton';
import { colors } from '../theme';

type ChartId = 'temp' | 'balance' | 'soilWater' | 'rhMean' | 'windMean' | 'radiation' | 'et0';
type BarChartId = Exclude<ChartId, 'temp'>;

/** Cada gráfico: título que diz o que a barra representa, unidade e como ler. */
const CHARTS: { id: ChartId; label: string; title: string; unit: string; digits: number; how: string }[] = [
  { id: 'balance', label: 'Balanço hídrico', title: 'Balanço hídrico: chuva − evapotranspiração', unit: 'mm', digits: 1, how: 'Barra para cima: choveu mais do que a atmosfera demandou. Para baixo: déficit.' },
  { id: 'soilWater', label: 'Água no solo', title: 'Água armazenada no solo, 0–100 cm', unit: 'mm', digits: 0, how: 'Sobe com a chuva, desce com a evaporação e a drenagem.' },
  { id: 'temp', label: 'Temperatura', title: 'Temperatura do ar: mínima, máxima e média', unit: '°C', digits: 1, how: 'A barra vai da mínima à máxima do dia; o traço branco é a média.' },
  { id: 'rhMean', label: 'Umidade do ar', title: 'Umidade relativa média do ar', unit: '%', digits: 0, how: 'Abaixo de 30% indica ar muito seco (maior demanda hídrica).' },
  { id: 'windMean', label: 'Vento', title: 'Velocidade média do vento (a 10 m de altura)', unit: 'km/h', digits: 1, how: 'Vento forte aumenta a evapotranspiração.' },
  { id: 'radiation', label: 'Radiação', title: 'Radiação solar global recebida por dia', unit: 'MJ/m²', digits: 1, how: 'Energia disponível para fotossíntese e evaporação.' },
  { id: 'et0', label: 'ET₀', title: 'Evapotranspiração de referência (FAO-56)', unit: 'mm', digits: 1, how: 'Água que uma grama de referência perderia por dia.' },
];

const fmt = (v: number | null | undefined, d = 1, unit = '') =>
  v === null || v === undefined ? '—' : `${v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })}${unit}`;

export function AgroScreen() {
  const { city, setCity, recents, clearRecents } = useSelectedCity();
  const { favorites } = useFavorites();
  const { model } = useResearchSettings();
  const wide = useBreakpoint() === 'wide';
  const [period, setPeriod] = useState<Period>({ kind: 'lastDays', days: 30 });
  const [chart, setChart] = useState<ChartId>('balance');
  const [baseText, setBaseText] = useState(String(DEFAULT_BASE_TEMP_C));

  const baseTemp = Number(baseText.replace(',', '.'));
  const validBase = Number.isFinite(baseTemp) && baseText.trim() !== '' ? baseTemp : DEFAULT_BASE_TEMP_C;

  const data = useAgroData(city, period, model);
  const today = todayIn(city?.timezone ?? 'America/Sao_Paulo');
  const label = periodLabel(period);

  const view = useMemo(() => {
    if (data.status !== 'ok') return null;
    const { days, range } = data;
    const s = computeAgroStats(days, validBase);
    const span = daysInclusive(range.start, range.end);
    const grouped = period.kind === 'year' || span > MAX_DAILY_BARS;
    const multiYear = range.start.slice(0, 4) !== range.end.slice(0, 4);
    const soil = soilSummary(days);
    const labelEvery = grouped ? (span > 730 ? 6 : span > 366 ? 3 : 1) : undefined;

    const monthDetail = (key: string, how: 'mean' | 'sum') =>
      `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} de ${key.slice(0, 4)} (${how === 'sum' ? 'soma' : 'média'} do mês)`;
    const series = (f: AgroField | ((d: AgroDay) => number | null), how: 'mean' | 'sum'): Bar[] =>
      grouped
        ? monthly(days, f, how, multiYear).map((p: SeriesPoint) => ({ ...p, detail: monthDetail(p.key, how) }))
        : days.map((d, i) => ({
            key: d.date,
            label: span <= 14 ? `${weekdayLabel(d.date)} ${d.date.slice(8, 10)}` : dayAxisLabel(d.date, days[i - 1]?.date),
            detail: `${weekdayLabel(d.date)}, ${formatBr(d.date)}`,
            value: typeof f === 'function' ? f(d) : d[f],
          }));

    const temp = grouped
      ? monthly(days, 'tmin', 'mean', multiYear).map((p, i) => ({
          key: p.key,
          label: p.label,
          min: p.value,
          max: monthly(days, 'tmax', 'mean', multiYear)[i]?.value ?? null,
          detail: monthDetail(p.key, 'mean'),
          mean: monthly(days, 'tmean', 'mean', multiYear)[i]?.value ?? null,
        }))
      : days.map((d, i) => ({
          key: d.date,
          label: span <= 14 ? `${weekdayLabel(d.date)} ${d.date.slice(8, 10)}` : dayAxisLabel(d.date, days[i - 1]?.date),
          detail: `${weekdayLabel(d.date)}, ${formatBr(d.date)}`,
          min: d.tmin,
          max: d.tmax,
          mean: d.tmean,
        }));

    const stats: Stat[] = [
      {
        label: 'Balanço hídrico',
        value: fmt(s.balance, 0, ' mm'),
        detail: `P ${fmt(s.precipSum, 0)} − ET₀ ${fmt(s.et0Sum, 0)} mm`,
      },
      {
        label: 'Índice de aridez (P/ET₀)',
        value: fmt(s.aridityIndex, 2),
        detail: s.aridityIndex === null ? undefined : `${aridityClass(s.aridityIndex)} (UNEP)`,
      },
      { label: 'Dias com déficit', value: `${s.deficitDays} de ${s.balanceDays}`, detail: 'P < ET₀' },
      {
        label: 'Maior veranico',
        value: s.longestDry ? `${s.longestDry.length} dias` : '0 dias',
        detail: s.longestDry ? `${shortDateLabel(s.longestDry.start)} a ${shortDateLabel(s.longestDry.end)} · < 1 mm` : undefined,
      },
      {
        label: 'Temperatura',
        value: fmt(s.tmeanAvg, 1, ' °C'),
        detail: `máx ${fmt(s.tmaxAbs?.value, 1)} · mín ${fmt(s.tminAbs?.value, 1)} °C`,
      },
      { label: `Dias com Tmax ≥ ${HEAT_STRESS_C} °C`, value: String(s.heatDays), detail: 'estresse térmico' },
      { label: 'Graus-dia', value: fmt(s.gdd, 0, ' °C·dia'), detail: `Tbase ${fmt(validBase, 1)} °C` },
      { label: 'Umidade relativa', value: fmt(s.rhMeanAvg, 0, '%'), detail: `mínima ${fmt(s.rhMinAbs?.value, 0)}%` },
      { label: 'Vento médio (10 m)', value: fmt(s.windMeanAvg, 1, ' km/h'), detail: `rajada máx ${fmt(s.windMaxAbs?.value, 1)} km/h` },
      { label: 'Radiação solar', value: fmt(s.radiationAvg, 1, ' MJ/m²'), detail: 'média diária' },
      {
        label: 'Água no solo (0–100 cm)',
        value: fmt(soil.storage.end?.value, 0, ' mm'),
        detail:
          soil.storage.start && soil.storage.end
            ? `${soil.storage.end.value >= soil.storage.start.value ? '+' : ''}${fmt(soil.storage.end.value - soil.storage.start.value, 0)} mm no período`
            : undefined,
      },
    ];

    const missing = days.filter((d) => d.precip === null || d.et0 === null || d.tmax === null).length;

    return {
      stats,
      temp,
      balance: series(dailyBalance, 'sum'),
      rhMean: series('rhMean', 'mean'),
      windMean: series('windMean', 'mean'),
      radiation: series('radiation', 'mean'),
      et0: series('et0', 'sum'),
      soilWater: series(rootZoneWater, 'mean'),
      soil,
      labelEvery,
      grouped,
      missing,
      csv: () => agroCsv({ city: city!, meta: data.meta, periodLabel: label }, days, s, validBase),
      fileSuffix: `agro_${range.start}_${range.end}_${data.meta.model}`,
    };
  }, [data, period, validBase, city, label]);

  const chartInfo = CHARTS.find((c) => c.id === chart)!;

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <PageContainer>
        <CitySearch onSelect={setCity} />

        {!city && (

          <HomeEmptyState

            variant="agro"

            favorites={favorites}

            recents={recents}

            onSelect={setCity}

            onClearRecents={clearRecents}

          />

        )}

        {city && (
          <>
            <Text style={styles.cityName}>{cityLabel(city)}</Text>
            <PeriodSelector period={period} onChange={setPeriod} today={today} allowHours={false} />

            {data.status === 'loading' && <ResultsSkeleton />}
            {data.status === 'error' && <Text style={styles.error}>Não foi possível carregar: {data.message}</Text>}

            {view && (
              <View key={`${city.id}|${label}|${model}`} style={wide ? styles.columns : styles.section}>
                <FadeIn style={wide ? styles.mainCol : styles.section}>
                  <Text style={styles.periodLabel}>{label}</Text>
                  {view.missing > 0 && (
                    <Text style={styles.warning}>
                      ⚠ {view.missing} {view.missing === 1 ? 'dia' : 'dias'} com variáveis faltando
                      {model === 'era5' || model === 'era5_land' ? ' (o modelo tem cerca de 5 dias de atraso)' : ''}
                      {model === 'era5_land' ? '; o ERA5-Land não fornece vento, radiação e ET₀ em parte do período' : ''}.
                    </Text>
                  )}
                  <StatsGrid stats={view.stats} />

                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                    {CHARTS.map((c) => (
                      <PressableScale key={c.id} scaleTo={0.94} haptic onPress={() => setChart(c.id)} style={[styles.chip, chart === c.id && styles.chipActive]}>
                        <Text style={[styles.chipText, chart === c.id && styles.chipTextActive]}>{c.label}</Text>
                      </PressableScale>
                    ))}
                  </ScrollView>
                  <View>
                    <Text style={styles.sectionTitle}>
                      {chartInfo.title} ({chartInfo.unit}
                      {view.grouped ? (chart === 'balance' || chart === 'et0' ? ', soma de cada mês' : ', média de cada mês') : ', por dia'})
                    </Text>
                    <Text style={styles.help}>{chartInfo.how}</Text>
                  </View>
                  {chart === 'temp' ? (
                    <TempRangeChart points={view.temp} labelEvery={view.labelEvery} />
                  ) : (
                    <BarChart
                      bars={view[chart as BarChartId]}
                      unit={chartInfo.unit}
                      digits={chartInfo.digits}
                      labelEvery={view.labelEvery}
                      zeroBased={chart !== 'soilWater'}
                      signLabels={chart === 'balance' ? { positive: 'excedente (chuva > ET₀)', negative: 'déficit (chuva < ET₀)' } : undefined}
                    />
                  )}
                  <SoilCard soil={view.soil} />
                </FadeIn>

                <FadeIn delay={120} style={wide ? styles.sideCol : styles.section}>
                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>Graus-dia</Text>
                    <Text style={styles.help}>
                      Temperatura-base da cultura (ex.: milho e feijão ≈ 10 °C, algodão ≈ 15 °C).
                    </Text>
                    <View style={styles.baseRow}>
                      <TextInput
                        value={baseText}
                        onChangeText={setBaseText}
                        keyboardType="decimal-pad"
                        style={styles.baseInput}
                        maxLength={5}
                        accessibilityLabel="Temperatura-base em graus Celsius"
                      />
                      <Text style={styles.help}>°C</Text>
                    </View>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>Como ler</Text>
                    <Text style={styles.help}>
                      • Balanço = precipitação − ET₀ (FAO-56 Penman-Monteith). Negativo indica demanda
                      atmosférica maior que a chuva; não considera solo nem cultura (para isso, use Kc e CAD).
                      {'\n'}• Índice de aridez P/ET₀: &lt; 0,2 árido · 0,2–0,5 semiárido · 0,5–0,65 subúmido seco.
                      Em períodos curtos é só indicativo; a classificação é climatológica (séries longas).
                      {'\n'}• Veranico: maior sequência de dias com chuva &lt; 1 mm.
                      {'\n'}• Vento a 10 m: para ET de cultura em 2 m, multiplique por ≈ 0,748 (FAO-56).
                    </Text>
                  </View>

                  <ExportButton label="Exportar CSV agrícola" fileName={csvFileName(city, view.fileSuffix)} build={view.csv} />
                  {data.status === 'ok' && (
                    <CityMapCard city={city} meta={data.meta} favorites={favorites} onSelect={setCity} />
                  )}
                  {data.status === 'ok' && <SourceCard meta={data.meta} />}
                </FadeIn>
              </View>
            )}
          </>
        )}
      </PageContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 40 },
  cityName: { color: colors.text, fontSize: 22, fontWeight: '700' },
  periodLabel: { color: colors.textMuted, fontSize: 13 },
  section: { gap: 16 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  mainCol: { flex: 3, minWidth: 0, gap: 16 },
  sideCol: { flex: 2, minWidth: 0, gap: 16 },
  chips: { gap: 8 },
  chip: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.rain, borderColor: colors.rain },
  chipText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.onPrimary },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  cardTitle: { color: colors.text, fontWeight: '600' },
  help: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  baseRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  baseInput: { backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, color: colors.text, width: 80, fontSize: 15 },
  warning: { color: colors.highlight, fontSize: 12, lineHeight: 17 },
  error: { color: colors.error },
});

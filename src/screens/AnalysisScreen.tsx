import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BarChart, type Bar } from '../components/BarChart';
import { formatNumber } from '../components/chartUtils';
import { CitySearch } from '../components/CitySearch';
import { DescriptiveTable } from '../components/DescriptiveTable';
import { ExportButton } from '../components/ExportButton';
import { HomeEmptyState } from '../components/HomeEmptyState';
import { CityMapCard } from '../components/map/CityMapCard';
import { MonthlyComparisonTable, type MonthRow } from '../components/MonthlyComparisonTable';
import { FadeIn } from '../components/motion/FadeIn';
import { PressableScale } from '../components/motion/PressableScale';
import { ResultsSkeleton } from '../components/motion/Skeleton';
import { PageContainer } from '../components/PageContainer';
import { SourceCard } from '../components/SourceCard';
import { StatsGrid, type Stat } from '../components/StatsGrid';
import { TrendCard } from '../components/TrendCard';
import { INDICES, type IndexId } from '../domain/analysisIndices';
import { cityLabel } from '../domain/cities';
import { BASE_END, BASE_START, classifyMonth, monthKey, seasonLabel } from '../domain/climatology';
import { addDays, formatBr, MONTH_NAMES, MONTH_SHORT, todayIn } from '../domain/dates';
import { csvFileName, analysisCsv } from '../domain/exportCsv';
import { computeDailyStats, describe } from '../domain/stats';
import { trendOf } from '../domain/trend';
import { useAnalysisData } from '../hooks/useAnalysisData';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { useFavorites } from '../hooks/useFavorites';
import { useSelectedCity } from '../state/SelectedCityContext';
import { colors } from '../theme';

const mm = (v: number, d = 0) => `${formatNumber(v, d)} mm`;

export function AnalysisScreen() {
  const { city, setCity, recents, clearRecents } = useSelectedCity();
  const { favorites } = useFavorites();
  const wide = useBreakpoint() === 'wide';
  const data = useAnalysisData(city);
  const [indexId, setIndexId] = useState<IndexId>('total');
  const [year, setYear] = useState<number | null>(null);

  const view = useMemo(() => {
    if (data.status !== 'ok' || !city) return null;
    const { normals, annual, totals, days, percentiles } = data;
    const firstYear = annual[0]?.year ?? BASE_START;
    const lastComplete = annual[annual.length - 1]?.year ?? BASE_END;
    const yesterday = addDays(todayIn(city.timezone), -1);
    const currentYear = Number(yesterday.slice(0, 4));
    const maxYear = currentYear > lastComplete ? currentYear : lastComplete;
    const selYear = Math.min(Math.max(year ?? lastComplete, firstYear), maxYear);
    const partial = selYear > lastComplete;

    // Ano escolhido vs normal (só meses completos).
    const rows: MonthRow[] = normals.months.map((n) => {
      const v = totals.get(monthKey(selYear, n.month)) ?? null;
      return { normal: n, value: v, cls: v === null ? null : classifyMonth(v, n) };
    });
    const doneRows = rows.filter((r) => r.value !== null);
    const yearSum = doneRows.reduce((a, r) => a + (r.value ?? 0), 0);
    const normalSum = doneRows.reduce((a, r) => a + r.normal.mean, 0);
    const yearAnom = normalSum ? ((yearSum - normalSum) / normalSum) * 100 : null;
    const anomalyBars: Bar[] = rows.map((r) => ({
      key: String(r.normal.month),
      label: MONTH_SHORT[r.normal.month - 1],
      detail: `${MONTH_NAMES[r.normal.month - 1]} de ${selYear}: ${r.value === null ? 'sem dado' : mm(r.value, 1)} · normal ${mm(r.normal.mean, 1)}`,
      value: r.value === null ? null : r.value - r.normal.mean,
    }));
    const normalBars: Bar[] = normals.months.map((n) => ({
      key: String(n.month),
      label: MONTH_SHORT[n.month - 1],
      detail: `${MONTH_NAMES[n.month - 1]}: média ${mm(n.mean, 1)} · mediana ${mm(n.median, 1)} (${n.n} anos)`,
      value: n.mean,
      highlight: normals.rainySeason.months.includes(n.month),
    }));

    // Série anual do índice escolhido + tendência.
    const ix = INDICES.find((i) => i.id === indexId)!;
    const series = annual.filter((a) => a[indexId] !== null).map((a) => ({ year: a.year, value: a[indexId] as number }));
    const trend = trendOf(series);
    const extremeYear = series.reduce<{ year: number; value: number } | null>(
      (best, p) => (!best || p.value > best.value ? p : best),
      null,
    );
    const seriesBars: Bar[] = series.map((p) => ({
      key: String(p.year),
      label: String(p.year),
      detail: `${p.year}`,
      value: p.value,
      highlight: p.year === extremeYear?.year,
    }));
    const seriesMean = series.length ? series.reduce((a, p) => a + p.value, 0) / series.length : 0;

    // Ranking e extremos da série inteira.
    const byTotal = [...annual].sort((a, b) => a.total - b.total);
    const anomOf = (t: number) => ((t - normals.annualMean) / normals.annualMean) * 100;
    const dailyStats = computeDailyStats(days);
    const annualDescriptive = describe(annual.map((a) => a.total));

    const climateStats: Stat[] = [
      { label: 'Normal anual', value: mm(normals.annualMean), detail: `${BASE_START}–${BASE_END}` },
      {
        label: 'Quadra chuvosa',
        value: seasonLabel(normals.rainySeason.months),
        detail: `${mm(normals.rainySeason.mean)} · ${formatNumber(normals.rainySeason.shareOfYear * 100, 0)}% do ano`,
      },
      {
        label: 'Mês mais chuvoso',
        value: MONTH_NAMES[[...normals.months].sort((a, b) => b.mean - a.mean)[0].month - 1],
        detail: mm([...normals.months].sort((a, b) => b.mean - a.mean)[0].mean),
      },
      {
        label: 'Mês mais seco',
        value: MONTH_NAMES[[...normals.months].sort((a, b) => a.mean - b.mean)[0].month - 1],
        detail: mm([...normals.months].sort((a, b) => a.mean - b.mean)[0].mean),
      },
    ];

    const extremeStats: Stat[] = [
      { label: 'P95 dos dias chuvosos', value: mm(percentiles.p95, 1), detail: 'limiar de dia muito chuvoso' },
      { label: 'P99 dos dias chuvosos', value: mm(percentiles.p99, 1), detail: 'limiar de dia extremamente chuvoso' },
      {
        label: 'Maior chuva diária',
        value: dailyStats.wettest ? mm(dailyStats.wettest.mm ?? 0, 1) : '—',
        detail: dailyStats.wettest ? formatBr(dailyStats.wettest.date) : undefined,
      },
      {
        label: 'Maior veranico da série',
        value: dailyStats.longestDry ? `${dailyStats.longestDry.length} dias` : '—',
        detail: dailyStats.longestDry ? `${formatBr(dailyStats.longestDry.start)} a ${formatBr(dailyStats.longestDry.end)}` : undefined,
      },
    ];

    return {
      firstYear,
      lastComplete,
      maxYear,
      selYear,
      partial,
      rows,
      yearSum,
      normalSum,
      yearAnom,
      doneMonths: doneRows.length,
      anomalyBars,
      normalBars,
      ix,
      trend,
      seriesBars,
      seriesMean,
      driest: byTotal.slice(0, 5).map((a) => ({ year: a.year, total: a.total, anom: anomOf(a.total) })),
      wettest: byTotal.slice(-5).reverse().map((a) => ({ year: a.year, total: a.total, anom: anomOf(a.total) })),
      climateStats,
      extremeStats,
      annualDescriptive,
      csv: () => analysisCsv({ city, meta: data.meta, periodLabel: `${days[0].date} a ${days[days.length - 1].date}` }, annual, normals, percentiles),
      fileSuffix: `analise_${days[0].date}_${days[days.length - 1].date}_era5`,
    };
  }, [data, city, indexId, year]);

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <PageContainer>
        <CitySearch onSelect={(c) => { setCity(c); setYear(null); }} />

        {!city && (
          <HomeEmptyState variant="analysis" favorites={favorites} recents={recents} onSelect={setCity} onClearRecents={clearRecents} />
        )}

        {city && (
          <>
            <Text style={styles.cityName}>{cityLabel(city)}</Text>
            <Text style={styles.subtitle}>
              Série diária ERA5 desde {BASE_START} · normal climatológica {BASE_START}–{BASE_END} (OMM)
            </Text>
            <View style={styles.note}>
              <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} style={styles.noteIcon} />
              <Text style={styles.noteText}>
                O ERA5 (~28 km) tende a <Text style={styles.strong}>subestimar a chuva</Text> em áreas de relevo e
                transição, como o Planalto da Borborema. Use a análise para comparar anos e tendências da mesma série;
                para valores absolutos, compare com a normal de estações do INMET ou da AESA.
              </Text>
            </View>

            {data.status === 'loading' && <ResultsSkeleton label={`Baixando ${new Date().getFullYear() - BASE_START} anos de dados diários…`} />}
            {data.status === 'error' && <Text style={styles.error}>Não foi possível carregar: {data.message}</Text>}

            {view && data.status === 'ok' && (
              <View key={`${city.id}`} style={styles.section}>
                {/* 1. Normal climatológica */}
                <FadeIn delay={60}>
                  <View style={styles.block}>
                    <Text style={styles.h2}>Normal climatológica {BASE_START}–{BASE_END}</Text>
                    <StatsGrid stats={view.climateStats} />
                    <Text style={styles.chartTitle}>Chuva média de cada mês (mm)</Text>
                    <BarChart bars={view.normalBars} unit="mm" digits={1} highlightLabel="quadra chuvosa" labelEvery={1} />
                  </View>
                </FadeIn>

                {/* 2. Ano vs normal */}
                <FadeIn delay={120}>
                  <View style={styles.block}>
                    <View style={styles.yearHeader}>
                      <Text style={styles.h2}>Ano comparado à normal</Text>
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() => setYear(view.selYear - 1)}
                          disabled={view.selYear <= view.firstYear}
                          hitSlop={10}
                          accessibilityLabel="Ano anterior"
                        >
                          <Text style={[styles.arrow, view.selYear <= view.firstYear && styles.arrowOff]}>‹</Text>
                        </Pressable>
                        <Text style={styles.yearText}>{view.selYear}</Text>
                        <Pressable
                          onPress={() => setYear(view.selYear + 1)}
                          disabled={view.selYear >= view.maxYear}
                          hitSlop={10}
                          accessibilityLabel="Próximo ano"
                        >
                          <Text style={[styles.arrow, view.selYear >= view.maxYear && styles.arrowOff]}>›</Text>
                        </Pressable>
                      </View>
                    </View>
                    <View style={styles.hero}>
                      <Text style={styles.heroLabel}>
                        {view.partial ? `${view.selYear} até ${MONTH_SHORT[view.doneMonths - 1]?.toLowerCase()} (${view.doneMonths} meses completos)` : `Total de ${view.selYear}`}
                      </Text>
                      <Text style={styles.heroValue}>{mm(view.yearSum)}</Text>
                      <Text style={[styles.heroDetail, view.yearAnom !== null && { color: view.yearAnom >= 0 ? colors.rain : colors.error }]}>
                        {view.yearAnom === null ? '' : `${view.yearAnom > 0 ? '+' : ''}${formatNumber(view.yearAnom, 0)}% `}
                        <Text style={styles.muted}>em relação à normal dos mesmos meses ({mm(view.normalSum)})</Text>
                      </Text>
                    </View>
                    <Text style={styles.chartTitle}>Anomalia mensal: chuva do mês − normal (mm)</Text>
                    <BarChart
                      bars={view.anomalyBars}
                      unit="mm"
                      digits={1}
                      labelEvery={1}
                      signLabels={{ positive: 'acima da normal', negative: 'abaixo da normal' }}
                    />
                    <MonthlyComparisonTable rows={view.rows} year={view.selYear} />
                  </View>
                </FadeIn>

                {/* 3. Série e tendência */}
                <FadeIn delay={180}>
                  <View style={styles.block}>
                    <Text style={styles.h2}>Série histórica e tendência</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                      {INDICES.map((i) => (
                        <PressableScale
                          key={i.id}
                          onPress={() => setIndexId(i.id)}
                          style={[styles.chip, indexId === i.id && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, indexId === i.id && styles.chipTextActive]}>{i.label}</Text>
                        </PressableScale>
                      ))}
                    </ScrollView>
                    <View>
                      <Text style={styles.chartTitle}>
                        {view.ix.title} ({view.ix.unit}), {view.firstYear}–{view.lastComplete}
                      </Text>
                      <Text style={styles.help}>{view.ix.how}</Text>
                    </View>
                    <BarChart
                      bars={view.seriesBars}
                      unit={view.ix.unit}
                      digits={view.ix.digits}
                      highlightLabel="maior valor da série"
                      reference={{ value: view.seriesMean, label: 'média da série' }}
                      labelEvery={5}
                    />
                    <View style={wide ? [styles.columns, styles.stretch] : styles.section}>
                      <View style={wide ? styles.col : undefined}>
                        <TrendCard
                          style={wide ? styles.fill : undefined}
                          trend={view.trend}
                          unit={view.ix.unit}
                          digits={view.ix.digits}
                          firstYear={view.firstYear}
                          lastYear={view.lastComplete}
                        />
                      </View>
                      <View style={wide ? styles.col : undefined}>
                        <DescriptiveTable unit="mm" columns={[{ title: 'Total anual', stats: view.annualDescriptive }]} />
                      </View>
                    </View>
                  </View>
                </FadeIn>

                {/* 4. Ranking e extremos */}
                <FadeIn delay={240}>
                  <View style={styles.block}>
                    <Text style={styles.h2}>Anos extremos</Text>
                    <View style={wide ? styles.columns : styles.section}>
                      <RankList title="Mais secos" items={view.driest} tone="dry" />
                      <RankList title="Mais chuvosos" items={view.wettest} tone="wet" />
                    </View>
                    <StatsGrid stats={view.extremeStats} />
                  </View>
                </FadeIn>

                <FadeIn delay={300}>
                  <View style={wide ? [styles.columns, styles.stretch] : styles.section}>
                    <View style={wide ? styles.col : styles.section}>
                      <ExportButton label="Exportar CSV da análise" fileName={csvFileName(city, view.fileSuffix)} build={view.csv} />
                      <SourceCard meta={data.meta} />
                    </View>
                    <View style={wide ? styles.col : undefined}>
                      <CityMapCard city={city} meta={data.meta} favorites={favorites} onSelect={setCity} />
                    </View>
                  </View>
                  {data.fromCache && <Text style={styles.cacheNote}>Série carregada do cache do aparelho (ERA5 de dias passados não muda).</Text>}
                </FadeIn>
              </View>
            )}
          </>
        )}
      </PageContainer>
    </ScrollView>
  );
}

function RankList({ title, items, tone }: { title: string; items: { year: number; total: number; anom: number }[]; tone: 'dry' | 'wet' }) {
  return (
    <View style={styles.rankCard}>
      <Text style={styles.rankTitle}>{title}</Text>
      {items.map((it, i) => (
        <View key={it.year} style={styles.rankRow}>
          <Text style={styles.rankPos}>{i + 1}º</Text>
          <Text style={styles.rankYear}>{it.year}</Text>
          <Text style={styles.rankTotal}>{mm(it.total)}</Text>
          <Text style={[styles.rankAnom, { color: tone === 'dry' ? colors.error : colors.rain }]}>
            {it.anom > 0 ? '+' : ''}
            {formatNumber(it.anom, 0)}%
          </Text>
        </View>
      ))}
      <Text style={styles.help}>Anomalia em relação à normal anual 1991–2020.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 40 },
  cityName: { color: colors.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: -8 },
  section: { gap: 16 },
  block: { gap: 12 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  col: { flex: 1, minWidth: 0, gap: 16 },
  h2: { color: colors.text, fontSize: 18, fontWeight: '700' },
  chartTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  help: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  note: { flexDirection: 'row', gap: 8 },
  noteIcon: { marginTop: 1 },
  noteText: { flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  stretch: { alignItems: 'stretch' },
  fill: { flex: 1 },
  strong: { color: colors.text, fontWeight: '600' },
  muted: { color: colors.textMuted },
  yearHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 10, paddingHorizontal: 12 },
  arrow: { color: colors.rain, fontSize: 28, paddingHorizontal: 4 },
  arrowOff: { color: colors.border },
  yearText: { color: colors.text, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  hero: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 16, gap: 2 },
  heroLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  heroValue: { color: colors.text, fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  heroDetail: { fontSize: 14, fontWeight: '600' },
  chips: { gap: 8 },
  chip: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.rain, borderColor: colors.rain },
  chipText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.onPrimary },
  rankCard: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, gap: 4 },
  rankTitle: { color: colors.text, fontWeight: '600', marginBottom: 4 },
  rankRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  rankPos: { width: 28, color: colors.textMuted, fontSize: 12 },
  rankYear: { width: 52, color: colors.text, fontWeight: '600', fontVariant: ['tabular-nums'] },
  rankTotal: { flex: 1, color: colors.text, textAlign: 'right', fontVariant: ['tabular-nums'] },
  rankAnom: { width: 60, textAlign: 'right', fontWeight: '600', fontVariant: ['tabular-nums'] },
  cacheNote: { color: colors.textMuted, fontSize: 11, marginTop: 8, textAlign: 'center' },
  error: { color: colors.error },
});

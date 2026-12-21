import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CitySearch } from '../components/CitySearch';
import { DailyTable } from '../components/DailyTable';
import { ExportButton } from '../components/ExportButton';
import { FavoriteStar } from '../components/FavoriteStar';
import { HomeEmptyState } from '../components/HomeEmptyState';
import { CountUp } from '../components/motion/CountUp';
import { FadeIn } from '../components/motion/FadeIn';
import { PressableScale } from '../components/motion/PressableScale';
import { ResultsSkeleton } from '../components/motion/Skeleton';
import { CityMapCard } from '../components/map/CityMapCard';
import { PageContainer } from '../components/PageContainer';
import { PeriodSelector } from '../components/PeriodSelector';
import { BarChart, type Bar } from '../components/BarChart';
import { dayAxisLabel } from '../components/chartUtils';
import { DescriptiveTable, type DescriptiveColumn } from '../components/DescriptiveTable';
import { SourceCard } from '../components/SourceCard';
import { StatsGrid, type Stat } from '../components/StatsGrid';
import { cityLabel } from '../domain/cities';
import { daysInclusive, formatBr, MONTH_NAMES, todayIn } from '../domain/dates';
import { csvFileName, dailyCsv, hourlyCsv } from '../domain/exportCsv';
import { MAX_DAILY_BARS, periodLabel, type Period } from '../domain/periods';
import { formatMm, shortDateLabel, weekdayLabel } from '../domain/rain';
import { computeDailyStats, computeHourlyStats, describe, groupByMonth, RAIN_THRESHOLD_MM } from '../domain/stats';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { useFavorites } from '../hooks/useFavorites';
import { useRainData } from '../hooks/useRainData';
import { useResearchSettings } from '../state/ResearchSettingsContext';
import { useSelectedCity } from '../state/SelectedCityContext';
import { colors } from '../theme';

const dayCount = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const ddmm = (iso: string) => shortDateLabel(iso);

export function MonitoringScreen() {
  const { city, setCity, recents, clearRecents } = useSelectedCity();
  const { model } = useResearchSettings();
  const { favorites, isFavorite, toggleFavorite, error: favError } = useFavorites();
  const [period, setPeriod] = useState<Period>({ kind: 'lastDays', days: 7 });

  const data = useRainData(city, period, model);
  const today = todayIn(city?.timezone ?? 'America/Sao_Paulo');
  const label = periodLabel(period);

  const view = useMemo(() => {
    if (data.status === 'hourly') {
      const s = computeHourlyStats(data.hours);
      const stats: Stat[] = [
        { label: 'Acumulado', value: formatMm(s.total) },
        { label: 'Horas com chuva', value: `${s.rainyHours} de ${data.hours.length}` },
        {
          label: 'Hora mais chuvosa',
          value: s.wettest ? formatMm(s.wettest.mm ?? 0) : '—',
          detail: s.wettest ? `${ddmm(s.wettest.time.slice(0, 10))} às ${s.wettest.time.slice(11, 16)}` : 'sem chuva',
        },
      ];
      const bars: Bar[] = data.hours.map((h) => ({
        key: h.time,
        label: `${h.time.slice(11, 13)}h`,
        detail: `${ddmm(h.time.slice(0, 10))}, ${h.time.slice(11, 13)}h–${String((Number(h.time.slice(11, 13)) + 1) % 24).padStart(2, '0')}h`,
        value: h.mm,
        highlight: h.time === s.wettest?.time,
      }));
      return {
        total: s.total,
        stats,
        bars,
        labelEvery: 3,
        chart: { unit: 'mm', highlightLabel: 'hora mais chuvosa', reference: undefined as { value: number; label: string } | undefined },
        descriptive: null as { columns: DescriptiveColumn[]; sdii: (string | null)[] } | null,
        missing: data.hours.filter((h) => h.mm === null).length,
        csv: () => hourlyCsv({ city: city!, meta: data.meta, periodLabel: label }, data.hours, s),
        fileSuffix: `24h_${data.hours[0]?.time.slice(0, 13).replace('T', '_')}h`,
      };
    }
    if (data.status === 'daily') {
      const s = computeDailyStats(data.days);
      const stats: Stat[] = [
        { label: 'Média diária', value: formatMm(s.dailyAverage) },
        { label: 'Dias com chuva', value: `${s.rainyDays} de ${s.daysWithData}`, detail: `≥ ${RAIN_THRESHOLD_MM} mm` },
        {
          label: 'Dia mais chuvoso',
          value: s.wettest ? formatMm(s.wettest.mm ?? 0) : '—',
          detail: s.wettest ? `${weekdayLabel(s.wettest.date)}, ${formatBr(s.wettest.date)}` : 'sem chuva',
        },
        {
          label: 'Maior sequência seca',
          value: s.longestDry ? dayCount(s.longestDry.length) : '0 dias',
          detail: s.longestDry ? `${ddmm(s.longestDry.start)} a ${ddmm(s.longestDry.end)}` : undefined,
        },
        {
          label: 'Secos até o fim do período',
          value: dayCount(s.currentDry),
          detail: `até ${formatBr(data.range.end)}`,
        },
      ];

      const span = daysInclusive(data.range.start, data.range.end);
      let bars: Bar[];
      let labelEvery: number | undefined;
      let months: ReturnType<typeof groupByMonth> = [];
      if (period.kind === 'year' || span > MAX_DAILY_BARS) {
        const multiYear = data.range.start.slice(0, 4) !== data.range.end.slice(0, 4);
        months = groupByMonth(data.days, multiYear);
        const wettestMonth = months.reduce<string | null>(
          (best, m) => (best === null || m.mm > (months.find((x) => x.key === best)?.mm ?? -1) ? m.key : best),
          null,
        );
        bars = months.map((m) => ({
          key: m.key,
          label: m.label,
          detail: `${MONTH_NAMES[Number(m.key.slice(5, 7)) - 1]} de ${m.key.slice(0, 4)} (total do mês)`,
          value: m.mm,
          highlight: m.key === wettestMonth && m.mm > 0,
        }));
        labelEvery = bars.length > 24 ? 6 : bars.length > 12 ? 3 : 1;
      } else {
        bars = data.days.map((d, i) => ({
          key: d.date,
          label: span <= 14 ? `${weekdayLabel(d.date)} ${d.date.slice(8, 10)}` : dayAxisLabel(d.date, data.days[i - 1]?.date),
          detail: `${weekdayLabel(d.date)}, ${formatBr(d.date)}`,
          value: d.mm,
          highlight: d.date === s.wettest?.date,
        }));
      }
      const grouped = period.kind === 'year' || span > MAX_DAILY_BARS;
      // Meses completos com dado, para a estatística dos totais mensais.
      const monthlyStats = grouped && months.length >= 2 ? describe(months.map((m) => m.mm)) : null;
      const columns: DescriptiveColumn[] = [{ title: 'Diária', stats: s.daily }];
      if (monthlyStats) columns.push({ title: 'Total mensal', stats: monthlyStats });
      return {
        total: s.total,
        stats,
        bars,
        labelEvery,
        grouped,
        chart: {
          unit: 'mm',
          highlightLabel: grouped ? 'mês mais chuvoso' : 'dia mais chuvoso',
          reference: grouped
            ? monthlyStats
              ? { value: monthlyStats.mean, label: 'média mensal' }
              : undefined
            : s.daily
              ? { value: s.daily.mean, label: 'média diária' }
              : undefined,
        },
        descriptive: {
          columns,
          sdii: columns.map((c, i) => (i === 0 && s.sdii !== null ? formatMm(s.sdii) : null)),
        },
        days: data.days,
        wettestDate: s.wettest?.date,
        missing: data.days.filter((d) => d.mm === null).length,
        csv: () => dailyCsv({ city: city!, meta: data.meta, periodLabel: label }, data.days, s),
        fileSuffix: `${data.range.start}_${data.range.end}_${data.meta.model}`,
      };
    }
    return null;
  }, [data, period, city, label]);

  const favorite = city ? isFavorite(city) : false;
  const wide = useBreakpoint() === 'wide';

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <PageContainer>
        <CitySearch onSelect={setCity} />

        {city && favorites.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {favorites.map((f) => (
              <PressableScale key={f.id} scaleTo={0.94} haptic onPress={() => setCity(f)} style={[styles.chip, city?.id === f.id && styles.chipActive]}>
                <Text style={[styles.chipText, city?.id === f.id && styles.chipTextActive]}>★ {f.name}</Text>
              </PressableScale>
            ))}
          </ScrollView>
        )}
        {favError && <Text style={styles.error}>{favError}</Text>}

        {!city && (

          <HomeEmptyState favorites={favorites} recents={recents} onSelect={setCity} onClearRecents={clearRecents} />

        )}

        {city && (
          <View style={styles.section}>
            <View style={styles.cityRow}>
              <Text style={styles.cityName}>{cityLabel(city)}</Text>
              <FavoriteStar active={favorite} onToggle={() => toggleFavorite(city)} />
            </View>

            <PeriodSelector period={period} onChange={setPeriod} today={today} />

            {data.status === 'loading' && <ResultsSkeleton />}
            {data.status === 'error' && <Text style={styles.error}>Não foi possível carregar: {data.message}</Text>}

            {view && (
              <>
                <View key={`${city.id}|${label}|${model}`} style={wide ? styles.columns : styles.section}>
                  <View style={wide ? styles.mainCol : styles.section}>
                    <FadeIn style={styles.hero}>
                      <Text style={styles.heroCaption}>Precipitação acumulada</Text>
                      <CountUp value={view.total} format={formatMm} style={styles.heroValue} />
                      <Text style={styles.heroPeriod}>{label}</Text>
                    </FadeIn>

                    {view.missing > 0 && (
                      <Text style={styles.warning}>
                        ⚠ {view.missing} {view.missing === 1 ? 'registro' : 'registros'} sem dado neste período
                        {model === 'era5' || model === 'era5_land' ? ' (o modelo tem cerca de 5 dias de atraso)' : ''}.
                        Eles não entram na média nem nas sequências secas.
                      </Text>
                    )}

                    <FadeIn delay={70}>
                      <StatsGrid stats={view.stats} />
                    </FadeIn>

                    <FadeIn delay={140} style={styles.section}>
                    <Text style={styles.sectionTitle}>
                      {data.status === 'hourly' ? 'Chuva por hora (mm em cada hora)' : view.grouped ? 'Chuva por mês (total de cada mês, mm)' : 'Chuva por dia (total de cada dia, mm)'}
                    </Text>
                    <BarChart
                    bars={view.bars}
                    labelEvery={view.labelEvery}
                    unit={view.chart.unit}
                    highlightLabel={view.chart.highlightLabel}
                    reference={view.chart.reference}
                  />
                  {view.descriptive && (
                    <DescriptiveTable
                      unit="mm"
                      columns={view.descriptive.columns}
                      extraRows={[
                        {
                          label: 'Intensidade média (SDII)',
                          help: `média só dos dias com ≥ ${RAIN_THRESHOLD_MM} mm`,
                          values: view.descriptive.sdii,
                        },
                      ]}
                    />
                  )}
                    </FadeIn>
                  </View>
                  <FadeIn delay={210} style={wide ? styles.sideCol : styles.section}>
                    {'days' in view && view.days && <DailyTable days={view.days} wettestDate={view.wettestDate} />}

                    <ExportButton fileName={csvFileName(city, view.fileSuffix)} build={view.csv} />

                    {(data.status === 'daily' || data.status === 'hourly') && (
                    <CityMapCard city={city} meta={data.meta} favorites={favorites} onSelect={setCity} />
                  )}
                  {(data.status === 'daily' || data.status === 'hourly') && <SourceCard meta={data.meta} />}
                  </FadeIn>
                </View>
              </>
            )}
          </View>
        )}
      </PageContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  chips: { gap: 8 },
  chip: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { borderColor: colors.highlight },
  chipText: { color: colors.textMuted, fontSize: 13 },
  chipTextActive: { color: colors.text },
  section: { gap: 16 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  mainCol: { flex: 3, minWidth: 0, gap: 16 },
  sideCol: { flex: 2, minWidth: 0, gap: 16 },
  cityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  cityName: { color: colors.text, fontSize: 22, fontWeight: '700', flexShrink: 1 },
  star: { color: colors.textMuted, fontSize: 28 },
  starActive: { color: colors.highlight },
  hero: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderColor: colors.border, borderWidth: 1 },
  heroCaption: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  heroValue: { color: colors.text, fontSize: 44, fontWeight: '700', marginVertical: 4, fontVariant: ['tabular-nums'] },
  heroPeriod: { color: colors.textMuted, fontSize: 13 },
  warning: { color: colors.highlight, fontSize: 12, lineHeight: 17 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  error: { color: colors.error },
});

import { StyleSheet, Text, View } from 'react-native';
import type { SoilSummary } from '../domain/agro';
import { shortDateLabel } from '../domain/rain';
import { colors } from '../theme';
import { formatNumber } from './chartUtils';

const pct = (theta: number | null | undefined) => (theta == null ? '—' : `${formatNumber(theta * 100, 1)}%`);

function Change({ start, end, unit, digits }: { start?: number; end?: number; unit: string; digits: number }) {
  if (start === undefined || end === undefined) return <Text style={styles.cell}>—</Text>;
  const diff = end - start;
  const arrow = Math.abs(diff) < 10 ** -digits / 2 ? '→' : diff > 0 ? '↑' : '↓';
  const color = arrow === '↑' ? colors.rain : arrow === '↓' ? colors.error : colors.textMuted;
  return (
    <Text style={[styles.cell, { color }]}>
      {arrow} {diff > 0 ? '+' : ''}
      {formatNumber(diff, digits)}
      {unit}
    </Text>
  );
}

/**
 * Umidade do solo explicada: água armazenada na zona radicular (mm) e umidade
 * volumétrica por camada no início e no fim do período.
 */
export function SoilCard({ soil }: { soil: SoilSummary }) {
  const st = soil.storage;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Umidade do solo</Text>

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>Água armazenada · 0–100 cm</Text>
        <Text style={styles.heroValue}>{st.end ? `${formatNumber(st.end.value, 0)} mm` : '—'}</Text>
        {st.start && st.end && (
          <Text style={styles.heroDetail}>
            em {shortDateLabel(st.end.date)} · era {formatNumber(st.start.value, 0)} mm em {shortDateLabel(st.start.date)} (
            {st.end.value - st.start.value >= 0 ? '+' : ''}
            {formatNumber(st.end.value - st.start.value, 0)} mm)
          </Text>
        )}
        {st.min && st.max && (
          <Text style={styles.heroDetail}>
            mín {formatNumber(st.min.value, 0)} mm ({shortDateLabel(st.min.date)}) · máx {formatNumber(st.max.value, 0)} mm (
            {shortDateLabel(st.max.date)})
          </Text>
        )}
      </View>

      <View style={styles.headerRow}>
        <Text style={[styles.cellLabel, styles.headerText]}>Camada</Text>
        <Text style={[styles.cell, styles.headerText]}>Início</Text>
        <Text style={[styles.cell, styles.headerText]}>Fim</Text>
        <Text style={[styles.cell, styles.headerText]}>Variação</Text>
      </View>
      {soil.layers.map((l) => (
        <View key={l.label} style={styles.row}>
          <Text style={styles.cellLabel}>{l.label}</Text>
          <Text style={styles.cell}>{pct(l.start?.value)}</Text>
          <Text style={styles.cell}>{pct(l.end?.value)}</Text>
          <Change start={l.start ? l.start.value * 100 : undefined} end={l.end ? l.end.value * 100 : undefined} unit=" p.p." digits={1} />
        </View>
      ))}
      {soil.soilTempAvg !== null && (
        <Text style={styles.note}>Temperatura média do solo (0–7 cm): {formatNumber(soil.soilTempAvg, 1)} °C</Text>
      )}

      <Text style={styles.note}>
        • Umidade volumétrica: 20% significa que 20% do volume do solo é água (0,20 m³/m³).{'\n'}• Água armazenada =
        umidade × espessura de cada camada (ex.: 20% × 1.000 mm = 200 mm). As camadas superficiais respondem rápido à
        chuva; as profundas mostram a reserva.{'\n'}• O modelo usa uma textura de solo genérica por célula de grade.
        Para saber se há água disponível para a cultura, compare com a capacidade de campo e o ponto de murcha do solo
        da área (análise física).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, gap: 4 },
  title: { color: colors.text, fontWeight: '600', marginBottom: 4 },
  hero: { backgroundColor: colors.bg, borderRadius: 10, padding: 12, marginBottom: 8, gap: 2 },
  heroLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  heroValue: { color: colors.text, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  heroDetail: { color: colors.textMuted, fontSize: 12 },
  headerRow: { flexDirection: 'row', paddingBottom: 6, borderBottomColor: colors.border, borderBottomWidth: 1 },
  headerText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', paddingVertical: 7, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
  cellLabel: { flex: 1.2, color: colors.text, fontSize: 13 },
  cell: { flex: 1, color: colors.text, fontSize: 13, textAlign: 'right', fontVariant: ['tabular-nums'] },
  note: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 6 },
});

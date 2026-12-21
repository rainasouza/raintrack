import { StyleSheet, Text, View } from 'react-native';
import type { MonthNormal, QuintileClass } from '../domain/climatology';
import { MONTH_SHORT } from '../domain/dates';
import { colors } from '../theme';
import { formatNumber } from './chartUtils';

export type MonthRow = { normal: MonthNormal; value: number | null; cls: QuintileClass | null };

const CLASS_COLOR: Record<QuintileClass, string> = {
  'muito seco': colors.error,
  seco: colors.error,
  normal: colors.textMuted,
  chuvoso: colors.rain,
  'muito chuvoso': colors.rain,
};

/** Mês a mês: normal, valor do ano, anomalia (%) e classe por quintis. */
export function MonthlyComparisonTable({ rows, year }: { rows: MonthRow[]; year: number }) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.month, styles.header]}>Mês</Text>
        <Text style={[styles.cell, styles.header]}>Normal</Text>
        <Text style={[styles.cell, styles.header]}>{year}</Text>
        <Text style={[styles.cell, styles.header]}>Anomalia</Text>
        <Text style={[styles.cls, styles.header]}>Classe</Text>
      </View>
      {rows.map((r) => {
        const anom = r.value === null || r.normal.mean === 0 ? null : ((r.value - r.normal.mean) / r.normal.mean) * 100;
        return (
          <View key={r.normal.month} style={styles.row}>
            <Text style={styles.month}>{MONTH_SHORT[r.normal.month - 1]}</Text>
            <Text style={styles.cell}>{formatNumber(r.normal.mean, 0)}</Text>
            <Text style={styles.cell}>{r.value === null ? '—' : formatNumber(r.value, 0)}</Text>
            <Text style={[styles.cell, anom !== null && { color: anom >= 0 ? colors.rain : colors.error }]}>
              {anom === null ? '—' : `${anom > 0 ? '+' : ''}${formatNumber(anom, 0)}%`}
            </Text>
            <Text style={[styles.cls, r.cls ? { color: CLASS_COLOR[r.cls] } : null]}>{r.cls ?? '—'}</Text>
          </View>
        );
      })}
      <Text style={styles.note}>
        Valores em mm. Classe por quintis dos totais do mesmo mês em 1991–2020: muito seco (&lt; P20), seco (P20–P40),
        normal (P40–P60), chuvoso (P60–P80), muito chuvoso (&gt; P80).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14 },
  headerRow: { flexDirection: 'row', paddingBottom: 6, borderBottomColor: colors.border, borderBottomWidth: 1 },
  header: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
  month: { width: 44, color: colors.text, fontSize: 13 },
  cell: { flex: 1, color: colors.text, fontSize: 13, textAlign: 'right', fontVariant: ['tabular-nums'] },
  cls: { flex: 1.6, color: colors.text, fontSize: 12, textAlign: 'right' },
  note: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 8 },
});

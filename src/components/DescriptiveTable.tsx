import { StyleSheet, Text, View } from 'react-native';
import type { Descriptive } from '../domain/stats';
import { colors } from '../theme';
import { formatNumber } from './chartUtils';

export type DescriptiveColumn = { title: string; stats: Descriptive | null };

type Props = {
  columns: DescriptiveColumn[];
  unit: string;
  /** Linhas extras específicas (ex.: intensidade média SDII). */
  extraRows?: { label: string; values: (string | null)[]; help?: string }[];
};

/** Tabela de estatística descritiva com explicação curta de cada medida. */
export function DescriptiveTable({ columns, unit, extraRows = [] }: Props) {
  const f = (v: number | null | undefined, d = 1) => (v === null || v === undefined ? '—' : `${formatNumber(v, d)} ${unit}`);
  const rows: { label: string; help: string; values: string[] }[] = [
    { label: 'Média', help: 'soma ÷ nº de valores', values: columns.map((c) => f(c.stats?.mean, 2)) },
    { label: 'Mediana', help: 'metade dos valores fica abaixo dela', values: columns.map((c) => f(c.stats?.median, 2)) },
    { label: 'Desvio-padrão', help: 'dispersão em torno da média (amostral, n − 1)', values: columns.map((c) => f(c.stats?.std, 2)) },
    {
      label: 'Coef. de variação',
      help: 'desvio ÷ média; acima de 100% indica chuva muito irregular',
      values: columns.map((c) => (c.stats?.cv == null ? '—' : `${formatNumber(c.stats.cv, 0)}%`)),
    },
    { label: 'Mínimo – máximo', help: '', values: columns.map((c) => (c.stats ? `${formatNumber(c.stats.min, 1)} – ${f(c.stats.max)}` : '—')) },
    { label: 'n', help: 'quantidade de valores com dado', values: columns.map((c) => (c.stats ? String(c.stats.n) : '—')) },
    ...extraRows.map((r) => ({ label: r.label, help: r.help ?? '', values: r.values.map((v) => v ?? '—') })),
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Estatística descritiva da precipitação</Text>
      <View style={styles.headerRow}>
        <Text style={[styles.cellLabel, styles.headerText]}> </Text>
        {columns.map((c) => (
          <Text key={c.title} style={[styles.cell, styles.headerText]}>
            {c.title}
          </Text>
        ))}
      </View>
      {rows.map((r) => (
        <View key={r.label} style={styles.row}>
          <View style={styles.cellLabel}>
            <Text style={styles.label}>{r.label}</Text>
            {r.help ? <Text style={styles.help}>{r.help}</Text> : null}
          </View>
          {r.values.map((v, i) => (
            <Text key={i} style={styles.cell}>
              {v}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, gap: 2 },
  title: { color: colors.text, fontWeight: '600', marginBottom: 6 },
  headerRow: { flexDirection: 'row', paddingBottom: 6, borderBottomColor: colors.border, borderBottomWidth: 1 },
  headerText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
  cellLabel: { flex: 1.6, paddingRight: 8 },
  label: { color: colors.text, fontSize: 13 },
  help: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  cell: { flex: 1, color: colors.text, fontSize: 13, textAlign: 'right', fontVariant: ['tabular-nums'] },
});

import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export type Stat = { label: string; value: string; detail?: string };

/** Cartões em duas colunas com os indicadores do período. */
export function StatsGrid({ stats }: { stats: Stat[] }) {
  return (
    <View style={styles.grid}>
      {stats.map((s) => (
        <View key={s.label} style={styles.card}>
          <Text style={styles.label}>{s.label}</Text>
          <Text style={styles.value}>{s.value}</Text>
          {s.detail && <Text style={styles.detail}>{s.detail}</Text>}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  label: { color: colors.textMuted, fontSize: 13 },
  value: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 4, fontVariant: ['tabular-nums'] },
  detail: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});

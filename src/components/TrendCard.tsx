import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { TrendResult } from '../domain/trend';
import { colors } from '../theme';
import { formatNumber } from './chartUtils';

type Props = {
  trend: TrendResult | null;
  unit: string;
  digits: number;
  firstYear: number;
  lastYear: number;
  /** Ex.: { flex: 1 } para ocupar a altura da coluna vizinha. */
  style?: StyleProp<ViewStyle>;
};

/** Resultado do Mann-Kendall + Sen em linguagem direta, com os números para a metodologia. */
export function TrendCard({ trend, unit, digits, firstYear, lastYear, style }: Props) {
  if (!trend) return <Text style={styles.note}>Série curta demais para testar tendência.</Text>;
  const slope = trend.slopePerDecade;
  const color = !trend.significant ? colors.textMuted : trend.s > 0 ? colors.rain : colors.error;
  const verdict = !trend.significant
    ? 'Sem tendência estatisticamente significativa'
    : `Tendência significativa de ${trend.direction}`;
  const pText = trend.p < 0.001 ? '< 0,001' : formatNumber(trend.p, 3);

  return (
    <View style={[styles.card, style]}>
      <Text style={styles.title}>Tendência {firstYear}–{lastYear}</Text>
      <Text style={[styles.verdict, { color }]}>{verdict}</Text>
      {slope !== null && (
        <Text style={styles.slope}>
          {slope > 0 ? '+' : ''}
          {formatNumber(slope, digits)} {unit} por década
          <Text style={styles.muted}> (declive de Sen)</Text>
        </Text>
      )}
      <View style={styles.row}>
        <Metric label="τ de Kendall" value={formatNumber(trend.tau, 3)} />
        <Metric label="Z" value={formatNumber(trend.z, 2)} />
        <Metric label="p-valor" value={pText} />
        <Metric label="n (anos)" value={String(trend.n)} />
      </View>
      <Text style={styles.note}>
        Teste de Mann-Kendall bilateral (α = 0,05), com correção para empates e sem correção de autocorrelação. A
        significância indica se a tendência é improvável por acaso; o declive de Sen estima o tamanho da mudança.
        Séries de reanálise podem conter descontinuidades (mudanças no sistema de observação).
      </Text>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  title: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  verdict: { fontSize: 19, fontWeight: '700', lineHeight: 24 },
  slope: { color: colors.text, fontSize: 16, fontWeight: '600' },
  muted: { color: colors.textMuted, fontWeight: '400', fontSize: 13 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  metric: { flexGrow: 1, flexBasis: '40%', backgroundColor: colors.bg, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  metricLabel: { color: colors.textMuted, fontSize: 12 },
  metricValue: { color: colors.text, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  // marginTop 'auto' assenta a nota no rodapé quando o card é esticado ao lado da tabela.
  note: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 'auto', paddingTop: 8 },
});

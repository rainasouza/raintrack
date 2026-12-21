import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../theme';
import { nativeDriver, useReducedMotion } from './useReducedMotion';

/** Bloco cinza que pulsa enquanto o conteúdo carrega. */
export function Skeleton({ width = '100%', height = 16, radius = 8, style }: { width?: DimensionValue; height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: nativeDriver }),
        Animated.timing(v, { toValue: 0.45, duration: 700, useNativeDriver: nativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, reduced]);

  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: colors.surfaceAlt, opacity: reduced ? 0.7 : v }, style]} />;
}

const BAR_HEIGHTS = [30, 55, 20, 70, 45, 85, 35, 60, 25, 50, 75, 40];

/** Forma do resultado (total, indicadores, gráfico) enquanto os dados chegam. `label` para esperas longas. */
export function ResultsSkeleton({ label }: { label?: string }) {
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={label ?? 'Carregando dados'}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.card}>
        <Skeleton width={150} height={12} />
        <Skeleton width={190} height={40} radius={10} />
        <Skeleton width={110} height={12} />
      </View>
      <View style={styles.stats}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.stat}>
            <Skeleton width="60%" height={11} />
            <Skeleton width="80%" height={22} />
          </View>
        ))}
      </View>
      <View style={[styles.card, styles.chart]}>
        {BAR_HEIGHTS.map((h, i) => (
          <Skeleton key={i} width={14} height={h * 1.4} radius={4} style={styles.bar} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  label: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 20, gap: 10 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 160, gap: 6 },
  bar: { flexShrink: 1 },
});

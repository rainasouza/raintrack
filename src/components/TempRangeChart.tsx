import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { colors } from '../theme';
import { formatNumber, niceScale } from './chartUtils';

export type TempPoint = {
  key: string;
  label: string;
  detail?: string;
  min: number | null;
  max: number | null;
  mean: number | null;
};

const HEIGHT = 170;
const AXIS_WIDTH = 44;
/** Espaço acima do maior valor, para o rótulo do topo do eixo e o valor da barra mais alta. */
const TOP_PAD = 18;
const MIN_SLOT = 10;
const LABEL_WIDTH = 44;

/** Faixa de temperatura: barra de Tmin a Tmax, traço na média, eixo em °C e leitura ao tocar. */
export function TempRangeChart({ points, labelEvery }: { points: TempPoint[]; labelEvery?: number }) {
  const [width, setWidth] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const values = points.flatMap((p) => [p.min, p.max]).filter((v): v is number => v !== null);
  if (values.length === 0) return <Text style={styles.empty}>Sem dados de temperatura.</Text>;

  const hottest = points.reduce<TempPoint | null>((best, p) => (p.max !== null && (!best || p.max > (best.max ?? -Infinity)) ? p : best), null);
  const selected = points.find((p) => p.key === selectedKey) ?? hottest;

  const scale = niceScale(Math.max(...values), Math.min(...values));
  const y = (v: number) => ((v - scale.min) / (scale.max - scale.min)) * HEIGHT;
  const plotWidth = Math.max(width - AXIS_WIDTH, 0);
  const slot = Math.max(MIN_SLOT, plotWidth / points.length);
  const barWidth = Math.max(3, Math.min(slot * 0.55, 22));
  const every = labelEvery ?? Math.max(1, Math.ceil(LABEL_WIDTH / slot));
  const f = (v: number | null) => (v === null ? '—' : `${formatNumber(v, 1)} °C`);

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} style={styles.container}>
      <View style={styles.readout}>
        {selected && (
          <Text style={styles.readoutText}>
            <Text style={styles.readoutDate}>{selected.detail ?? selected.label}</Text>
            {'  ·  '}mín <Text style={styles.strong}>{f(selected.min)}</Text> · média{' '}
            <Text style={styles.strong}>{f(selected.mean)}</Text> · máx <Text style={styles.strong}>{f(selected.max)}</Text>
            {selected === hottest && !selectedKey ? <Text style={styles.tag}>  (mais quente)</Text> : null}
          </Text>
        )}
      </View>

      {width > 0 && (
        <>
        <Text style={styles.unitRow}>°C</Text>
        <View style={styles.chartRow}>
          <View style={[styles.yAxis, { height: HEIGHT + TOP_PAD }]}>
            {scale.ticks.map((t) => (
              <Text key={t} style={[styles.yTick, { bottom: y(t) - 7 }]}>
                {formatNumber(t, 0)}
              </Text>
            ))}
          </View>
          <ScrollView horizontal scrollEnabled={slot * points.length > plotWidth + 1} showsHorizontalScrollIndicator={false}>
            <View style={{ width: slot * points.length }}>
              <View style={{ height: HEIGHT + TOP_PAD }}>
                {scale.ticks.map((t) => (
                  <View key={t} style={[styles.grid, { bottom: y(t) }]} />
                ))}
                <View style={styles.bars}>
                  {points.map((p) => (
                    <Pressable
                      key={p.key}
                      onPress={() => setSelectedKey(p.key)}
                      onHoverIn={() => setSelectedKey(p.key)}
                      style={{ width: slot, height: HEIGHT + TOP_PAD }}
                      accessibilityLabel={`${p.detail ?? p.label}: mínima ${f(p.min)}, máxima ${f(p.max)}`}
                    >
                      {selected?.key === p.key && <View style={styles.selectedBg} />}
                      {p.min !== null && p.max !== null && (
                        <View
                          style={[
                            styles.range,
                            { left: (slot - barWidth) / 2, width: barWidth, bottom: y(p.min), height: Math.max(2, y(p.max) - y(p.min)) },
                          ]}
                        />
                      )}
                      {p.mean !== null && (
                        <View style={[styles.mean, { left: (slot - barWidth * 1.5) / 2, width: barWidth * 1.5, bottom: y(p.mean) - 1 }]} />
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.xAxis}>
                {points.map((p, i) => (
                  <View key={p.key} style={{ width: slot, alignItems: 'center' }}>
                    {(i % every === 0 || i === points.length - 1) && (
                      <Text numberOfLines={1} style={styles.xLabel}>
                        {p.label}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
        </>
      )}

      <View style={styles.legend}>
        <Text style={styles.legendItem}>
          <Text style={{ color: colors.highlight }}>▮</Text> da mínima à máxima
        </Text>
        <Text style={styles.legendItem}>
          <Text style={{ color: colors.text }}>━</Text> média
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  readout: { minHeight: 22, justifyContent: 'center' },
  readoutText: { color: colors.textMuted, fontSize: 13 },
  readoutDate: { color: colors.text },
  strong: { color: colors.text, fontWeight: '700' },
  tag: { color: colors.highlight },
  chartRow: { flexDirection: 'row' },
  yAxis: { width: AXIS_WIDTH },
  yTick: { position: 'absolute', right: 6, color: colors.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] },
  unitRow: { width: AXIS_WIDTH, textAlign: 'right', paddingRight: 6, color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  grid: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  bars: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row' },
  selectedBg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.surfaceAlt, opacity: 0.6, borderRadius: 4 },
  range: { position: 'absolute', backgroundColor: colors.highlight, borderRadius: 3, opacity: 0.9 },
  mean: { position: 'absolute', height: 2, backgroundColor: colors.text },
  xAxis: { flexDirection: 'row', marginTop: 4 },
  xLabel: { color: colors.textMuted, fontSize: 11, textAlign: 'center', width: LABEL_WIDTH },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, marginTop: 4 },
  legendItem: { color: colors.textMuted, fontSize: 11 },
  empty: { color: colors.textMuted },
});

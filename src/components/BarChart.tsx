import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { colors } from '../theme';
import { formatNumber, niceScale } from './chartUtils';

export type Bar = {
  key: string;
  /** Texto curto no eixo X (ex.: "20/nov", "21", "Jan"). */
  label: string;
  /** Descrição completa mostrada ao tocar (ex.: "Qui, 10/12/2026"). */
  detail?: string;
  value: number | null;
  highlight?: boolean;
};

type Props = {
  bars: Bar[];
  /** Unidade do eixo e da leitura, ex.: "mm", "%", "km/h". */
  unit: string;
  digits?: number;
  /** Linha de referência (ex.: média do período). */
  reference?: { value: number; label: string };
  /** O que a barra destacada significa, para a legenda (ex.: "dia mais chuvoso"). */
  highlightLabel?: string;
  /** Mostra rótulo no eixo X a cada N barras (o primeiro e o último sempre aparecem). */
  labelEvery?: number;
  /** Eixo Y começando em zero (padrão). Desligue para variáveis como umidade do solo. */
  zeroBased?: boolean;
  /** Cor das barras negativas (ex.: déficit hídrico). Valores negativos crescem para baixo a partir do zero. */
  negativeColor?: string;
  /** Texto da legenda para barras positivas/negativas (ex.: "excedente", "déficit"). */
  signLabels?: { positive: string; negative: string };
  height?: number;
};

const AXIS_WIDTH = 44;
/** Espaço acima do maior valor, para o rótulo do topo do eixo e o valor da barra mais alta. */
const TOP_PAD = 18;
const MIN_SLOT = 10;
const LABEL_WIDTH = 44;

/**
 * Gráfico de barras legível: eixo Y com unidade e grade, rótulos de data com mês,
 * linha de referência, legenda e leitura do valor ao tocar (ou passar o mouse, na web).
 * Feito com Views: roda no Expo Go, Android, iOS e web sem dependência nativa.
 */
export function BarChart({
  bars,
  unit,
  digits = 1,
  reference,
  highlightLabel,
  labelEvery,
  zeroBased = true,
  negativeColor = colors.error,
  signLabels,
  height = 170,
}: Props) {
  const [width, setWidth] = useState(0);
  const highlighted = bars.find((b) => b.highlight);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = bars.find((b) => b.key === selectedKey) ?? highlighted ?? null;

  const values = bars.map((b) => b.value).filter((v): v is number => v !== null);
  const dataMax = Math.max(...values, reference?.value ?? 0, zeroBased ? 1e-6 : -Infinity);
  const dataMin = zeroBased ? Math.min(0, ...values) : Math.min(...values);
  const scale = niceScale(values.length ? dataMax : 1, values.length ? dataMin : 0);
  const y = (v: number) => ((v - scale.min) / (scale.max - scale.min)) * height;
  /** Linha de onde as barras partem: zero, ou o fundo do eixo quando ele não começa em zero. */
  const base = zeroBased ? 0 : scale.min;

  const plotWidth = Math.max(width - AXIS_WIDTH, 0);
  const slot = bars.length ? Math.max(MIN_SLOT, plotWidth / bars.length) : MIN_SLOT;
  const contentWidth = slot * bars.length;
  const barWidth = Math.max(3, Math.min(slot * 0.7, 36));
  const every = labelEvery ?? Math.max(1, Math.ceil(LABEL_WIDTH / slot));
  const showValues = slot >= 34;

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const fmt = (v: number) => `${formatNumber(v, digits)} ${unit}`;

  return (
    <View onLayout={onLayout} style={styles.container}>
      {/* Leitura do valor selecionado */}
      <View style={styles.readout}>
        {selected ? (
          <Text style={styles.readoutText}>
            <Text style={styles.readoutDate}>{selected.detail ?? selected.label}</Text>
            {'  ·  '}
            <Text style={styles.readoutValue}>{selected.value === null ? 'sem dado' : fmt(selected.value)}</Text>
            {selected === highlighted && highlightLabel ? <Text style={styles.readoutTag}>{`  (${highlightLabel})`}</Text> : null}
          </Text>
        ) : (
          <Text style={styles.readoutHint}>Toque numa barra para ver o valor</Text>
        )}
      </View>

      {width > 0 && (
        <>
        <Text style={styles.unitRow}>{unit}</Text>
        <View style={styles.chartRow}>
          {/* Eixo Y */}
          <View style={[styles.yAxis, { height: height + TOP_PAD }]}>
            {scale.ticks.map((t) => (
              <Text key={t} style={[styles.yTick, { bottom: y(t) - 7 }]}>
                {formatNumber(t, t % 1 === 0 ? 0 : digits)}
              </Text>
            ))}
          </View>

          <ScrollView horizontal scrollEnabled={contentWidth > plotWidth + 1} showsHorizontalScrollIndicator={false}>
            <View style={{ width: contentWidth }}>
              <View style={{ height: height + TOP_PAD }}>
                {/* Grade */}
                {scale.ticks.map((t) => (
                  <View key={t} style={[styles.grid, { bottom: y(t) }, t === 0 && styles.gridZero]} />
                ))}

                {/* Barras */}
                <View style={styles.bars}>
                  {bars.map((b) => {
                    const isSelected = selected?.key === b.key;
                    return (
                      <Pressable
                        key={b.key}
                        onPress={() => setSelectedKey(b.key)}
                        onHoverIn={() => setSelectedKey(b.key)}
                        style={[styles.slot, { width: slot, height: height + TOP_PAD }]}
                        accessibilityRole="button"
                        accessibilityLabel={`${b.detail ?? b.label}: ${b.value === null ? 'sem dado' : fmt(b.value)}`}
                      >
                        {isSelected && <View style={styles.selectedBg} />}
                        {b.value === null ? (
                          <Text style={styles.missing}>×</Text>
                        ) : (
                          <>
                            {showValues && (
                              <Text style={[styles.barValue, { width: slot, bottom: b.value >= base ? y(b.value) + 2 : y(b.value) - 13 }]}>
                                {formatNumber(b.value, digits)}
                              </Text>
                            )}
                            <View
                              style={[
                                styles.bar,
                                {
                                  width: barWidth,
                                  left: (slot - barWidth) / 2,
                                  bottom: y(Math.min(b.value, base)),
                                  height: Math.max(Math.abs(y(b.value) - y(base)), b.value !== base ? 2 : 0),
                                },
                                b.value === 0 && styles.barZero,
                                b.value < 0 && [styles.barNegative, { backgroundColor: negativeColor }],
                                b.highlight && styles.barHighlight,
                                isSelected && styles.barSelected,
                              ]}
                            />
                          </>
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                {/* Linha de referência */}
                {reference && reference.value > scale.min && (
                  <View pointerEvents="none" style={[styles.refLine, { bottom: y(reference.value) }]} />
                )}
              </View>

              {/* Eixo X */}
              <View style={styles.xAxis}>
                {bars.map((b, i) => (
                  <View key={b.key} style={{ width: slot, alignItems: 'center' }}>
                    {(i % every === 0 || i === bars.length - 1) && (
                      <Text numberOfLines={1} style={[styles.xLabel, { width: LABEL_WIDTH }]}>
                        {b.label}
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

      {/* Legenda */}
      <View style={styles.legend}>
        {signLabels && (
          <>
            <Text style={styles.legendItem}>
              <Text style={{ color: colors.rain }}>■</Text> {signLabels.positive}
            </Text>
            <Text style={styles.legendItem}>
              <Text style={{ color: negativeColor }}>■</Text> {signLabels.negative}
            </Text>
          </>
        )}
        {highlightLabel && highlighted && (
          <Text style={styles.legendItem}>
            <Text style={{ color: colors.highlight }}>■</Text> {highlightLabel}
          </Text>
        )}
        {reference && (
          <Text style={styles.legendItem}>
            <Text style={{ color: colors.text }}>╌</Text> {reference.label}: {fmt(reference.value)}
          </Text>
        )}
        {values.length < bars.length && (
          <Text style={styles.legendItem}>
            <Text style={{ color: colors.textMuted }}>×</Text> sem dado
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  readout: { minHeight: 22, justifyContent: 'center' },
  readoutText: { color: colors.textMuted, fontSize: 13 },
  readoutDate: { color: colors.text },
  readoutValue: { color: colors.text, fontWeight: '700' },
  readoutTag: { color: colors.highlight },
  readoutHint: { color: colors.textMuted, fontSize: 12, fontStyle: 'italic' },
  chartRow: { flexDirection: 'row' },
  yAxis: { width: AXIS_WIDTH, position: 'relative' },
  yTick: { position: 'absolute', right: 6, color: colors.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] },
  unitRow: { width: AXIS_WIDTH, textAlign: 'right', paddingRight: 6, color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  grid: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  gridZero: { height: 1.5, backgroundColor: colors.textMuted },
  bars: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row' },
  slot: { alignItems: 'center', justifyContent: 'flex-end' },
  selectedBg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.surfaceAlt, opacity: 0.6, borderRadius: 4 },
  bar: { position: 'absolute', backgroundColor: colors.rain, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  barNegative: { borderTopLeftRadius: 0, borderTopRightRadius: 0, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  barZero: { backgroundColor: colors.rainDim },
  barHighlight: { backgroundColor: colors.highlight },
  barSelected: { opacity: 1, borderWidth: 1, borderColor: colors.text },
  barValue: { position: 'absolute', left: 0, textAlign: 'center', color: colors.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] },
  missing: { color: colors.textMuted, fontSize: 11, marginBottom: 2 },
  refLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.text, opacity: 0.8 },
  xAxis: { flexDirection: 'row', marginTop: 4 },
  xLabel: { color: colors.textMuted, fontSize: 11, textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 4 },
  legendItem: { color: colors.textMuted, fontSize: 11 },
});

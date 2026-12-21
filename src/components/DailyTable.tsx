import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DailyRain } from '../api/types';
import { formatBr } from '../domain/dates';
import { formatMm, weekdayLabel } from '../domain/rain';
import { colors } from '../theme';

type Props = { days: DailyRain[]; wettestDate?: string };

/** Lista "dia a dia" recolhível: responde "quanto choveu em cada dia de novembro?". */
export function DailyTable({ days, wettestDate }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={16} color={colors.rainText} />
        <Text style={styles.toggleText}>Ver dia a dia ({days.length} dias)</Text>
      </Pressable>
      {open && (
        // Lista longa (ex.: 353 dias) rola dentro do card em vez de esticar a página.
        <ScrollView style={styles.list} nestedScrollEnabled showsVerticalScrollIndicator>
          {days.map((d) => (
            <View key={d.date} style={[styles.row, d.date === wettestDate && styles.rowHighlight]}>
              <Text style={styles.date}>
                {weekdayLabel(d.date)} · {formatBr(d.date)}
              </Text>
              <Text style={[styles.mm, (d.mm ?? 0) === 0 && styles.mmZero]}>
                {d.mm === null ? 'sem dado' : formatMm(d.mm)}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.surface, borderRadius: 12, borderColor: colors.border, borderWidth: 1, overflow: 'hidden' },
  toggle: { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 6 },
  list: { maxHeight: 360 },
  toggleText: { color: colors.rainText, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 8, borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
  rowHighlight: { backgroundColor: colors.highlightSoft },
  date: { color: colors.text, fontVariant: ['tabular-nums'] },
  mm: { color: colors.text, fontWeight: '600', fontVariant: ['tabular-nums'] },
  mmZero: { color: colors.textMuted, fontWeight: '400' },
});

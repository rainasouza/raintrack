import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { addDays, formatBr, MONTH_NAMES } from '../domain/dates';
import { MIN_DATE, parseCustomRange, type Period } from '../domain/periods';
import { PressableScale } from './motion/PressableScale';
import { colors } from '../theme';

type Props = {
  period: Period;
  onChange: (period: Period) => void;
  /** Hoje no fuso da cidade, para limitar os seletores até o último dia completo. */
  today: string;
  /** Mostra a opção "24 h" (só faz sentido para chuva horária). Padrão: true. */
  allowHours?: boolean;
};

type Tab = 'hours24' | 7 | 15 | 30 | 'month' | 'year' | 'custom';

const TABS: { id: Tab; label: string }[] = [
  { id: 'hours24', label: '24 h' },
  { id: 7, label: '7 dias' },
  { id: 15, label: '15 dias' },
  { id: 30, label: '30 dias' },
  { id: 'month', label: 'Mês' },
  { id: 'year', label: 'Ano' },
  { id: 'custom', label: 'Personalizado' },
];

function activeTab(p: Period): Tab {
  return p.kind === 'lastDays' ? p.days : p.kind;
}

export function PeriodSelector({ period, onChange, today, allowHours = true }: Props) {
  const yesterday = addDays(today, -1);
  const maxYear = Number(yesterday.slice(0, 4));
  const maxMonth = Number(yesterday.slice(5, 7));
  const minYear = Number(MIN_DATE.slice(0, 4));

  const [startText, setStartText] = useState(period.kind === 'custom' ? formatBr(period.start) : '');
  const [endText, setEndText] = useState(period.kind === 'custom' ? formatBr(period.end) : formatBr(yesterday));
  const [customError, setCustomError] = useState<string | null>(null);
  const [showCustom, setShowCustom] = useState(period.kind === 'custom');

  const current = showCustom ? 'custom' : activeTab(period);

  const selectTab = (tab: Tab) => {
    setShowCustom(tab === 'custom');
    setCustomError(null);
    if (tab === 'custom') return; // só aplica ao tocar em "Consultar"
    if (tab === 'hours24') onChange({ kind: 'hours24' });
    else if (tab === 'month') onChange({ kind: 'month', year: maxYear, month: maxMonth });
    else if (tab === 'year') onChange({ kind: 'year', year: maxYear });
    else onChange({ kind: 'lastDays', days: tab });
  };

  const stepMonth = (delta: number) => {
    if (period.kind !== 'month') return;
    const index = period.year * 12 + (period.month - 1) + delta;
    const year = Math.floor(index / 12);
    const month = (index % 12) + 1;
    if (year < minYear || year > maxYear || (year === maxYear && month > maxMonth)) return;
    onChange({ kind: 'month', year, month });
  };

  const stepYear = (delta: number) => {
    if (period.kind !== 'year') return;
    const year = period.year + delta;
    if (year < minYear || year > maxYear) return;
    onChange({ kind: 'year', year });
  };

  const applyCustom = () => {
    const result = parseCustomRange(startText, endText, today);
    if (!result.ok) {
      setCustomError(result.error);
      return;
    }
    setCustomError(null);
    onChange({ kind: 'custom', start: result.start, end: result.end });
  };

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {TABS.filter((t) => allowHours || t.id !== 'hours24').map((t) => (
          <PressableScale haptic scaleTo={0.94}
            key={String(t.id)}
            onPress={() => selectTab(t.id)}
            style={[styles.tab, current === t.id && styles.tabActive]}
          >
            <Text style={[styles.tabText, current === t.id && styles.tabTextActive]}>{t.label}</Text>
          </PressableScale>
        ))}
      </ScrollView>

      {!showCustom && period.kind === 'month' && (
        <Stepper
          label={`${MONTH_NAMES[period.month - 1]} de ${period.year}`}
          onPrev={() => stepMonth(-1)}
          onNext={() => stepMonth(1)}
          nextDisabled={period.year === maxYear && period.month === maxMonth}
        />
      )}
      {!showCustom && period.kind === 'year' && (
        <Stepper
          label={String(period.year)}
          onPrev={() => stepYear(-1)}
          onNext={() => stepYear(1)}
          prevDisabled={period.year <= minYear}
          nextDisabled={period.year >= maxYear}
        />
      )}

      {showCustom && (
        <View style={styles.custom}>
          <View style={styles.customRow}>
            <DateField label="De" value={startText} onChange={setStartText} />
            <DateField label="Até" value={endText} onChange={setEndText} />
          </View>
          {customError && <Text style={styles.error}>{customError}</Text>}
          <PressableScale onPress={applyCustom} style={({ pressed }) => [styles.apply, pressed && { opacity: 0.7 }]}>
            <Text style={styles.applyText}>Consultar</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

function Stepper(props: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={props.onPrev} disabled={props.prevDisabled} hitSlop={10} accessibilityLabel="Anterior">
        <Text style={[styles.arrow, props.prevDisabled && styles.arrowDisabled]}>‹</Text>
      </Pressable>
      <Text style={styles.stepperLabel}>{props.label}</Text>
      <Pressable onPress={props.onNext} disabled={props.nextDisabled} hitSlop={10} accessibilityLabel="Próximo">
        <Text style={[styles.arrow, props.nextDisabled && styles.arrowDisabled]}>›</Text>
      </Pressable>
    </View>
  );
}

function DateField(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={styles.dateField}>
      <Text style={styles.dateLabel}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        placeholder="DD/MM/AAAA"
        placeholderTextColor={colors.textMuted}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        style={styles.dateInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  tabs: { gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  tabActive: { backgroundColor: colors.rain, borderColor: colors.rain },
  tabText: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: colors.onPrimary },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 },
  stepperLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  arrow: { color: colors.rain, fontSize: 28, paddingHorizontal: 8 },
  arrowDisabled: { color: colors.border },
  custom: { gap: 10 },
  customRow: { flexDirection: 'row', gap: 10 },
  dateField: { flex: 1, gap: 4 },
  dateLabel: { color: colors.textMuted, fontSize: 12 },
  dateInput: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 15 },
  apply: { backgroundColor: colors.rain, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  applyText: { color: colors.onPrimary, fontWeight: '700' },
  error: { color: colors.error },
});

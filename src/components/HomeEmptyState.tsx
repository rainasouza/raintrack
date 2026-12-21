import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { resolveCity } from '../api/geocoding';
import type { City } from '../api/types';
import { formatMm } from '../domain/rain';
import { SEMIARID_SUGGESTIONS } from '../domain/suggestions';
import { useFavoriteSummaries } from '../hooks/useFavoriteSummaries';
import { OverviewMapCard } from './map/OverviewMapCard';
import { PressableScale } from './motion/PressableScale';
import { colors } from '../theme';

type Variant = 'rain' | 'agro' | 'analysis';

type Props = {
  /** Texto e atalhos da aba onde aparece: chuva (Monitoramento) ou agrícola. */
  variant?: Variant;
  favorites: City[];
  recents: City[];
  onSelect: (city: City) => void;
  onClearRecents: () => void;
};

type Feature = { icon: keyof typeof Ionicons.glyphMap; title: string; text: string };

const CONTENT: Record<
  Variant,
  { title: string; subtitle: string; features: Feature[]; cta: { label: string; href: '/' | '/agro' | '/analise'; icon: keyof typeof Ionicons.glyphMap } }
> = {
  rain: {
    title: 'Quanto choveu no seu município?',
    subtitle:
      'Pesquise acima, toque no mapa ou escolha um atalho. Os dados vêm de reanálises meteorológicas (Open-Meteo), com fonte e metodologia em cada consulta.',
    features: [
      { icon: 'calendar-outline', title: 'Qualquer período', text: 'Últimas 24 h, 7, 15 e 30 dias, um mês, um ano ou um intervalo desde 1940.' },
      { icon: 'stats-chart-outline', title: 'Indicadores', text: 'Dia mais chuvoso, veranicos, média, mediana e desvio-padrão.' },
      { icon: 'leaf-outline', title: 'Agrícola', text: 'Temperatura, umidade, vento, radiação, ET₀, balanço hídrico e solo.' },
      { icon: 'download-outline', title: 'Exportar e citar', text: 'CSV com metadados, modelo, célula de grade e referências (DOI).' },
    ],
    cta: { label: 'Abrir o monitoramento agrícola', href: '/agro', icon: 'leaf-outline' },
  },
  agro: {
    title: 'Monitoramento agrícola',
    subtitle:
      'Escolha um município para ver as condições de cultivo, com indicadores pensados para o semiárido, exportação em CSV e fontes citáveis.',
    features: [
      { icon: 'water-outline', title: 'Balanço hídrico', text: 'Chuva − ET₀ (FAO-56), dias com déficit e índice de aridez (UNEP).' },
      { icon: 'layers-outline', title: 'Água no solo', text: 'Reserva em 0–100 cm (mm) e umidade por camada, de 0 a 255 cm.' },
      { icon: 'thermometer-outline', title: 'Temperatura e graus-dia', text: 'Mínima, média, máxima, dias ≥ 35 °C e graus-dia pela temperatura-base da cultura.' },
      { icon: 'partly-sunny-outline', title: 'Ar e energia', text: 'Umidade relativa, vento a 10 m e radiação solar diária.' },
    ],
    cta: { label: 'Ver a chuva no Monitoramento', href: '/', icon: 'rainy-outline' },
  },
  analysis: {
    title: 'Análise climatológica',
    subtitle:
      'Escolha um município para comparar a chuva com a normal 1991–2020, ver anomalias, extremos e testar tendências nos últimos 35 anos (série ERA5).',
    features: [
      { icon: 'bar-chart-outline', title: 'Normal climatológica', text: 'Chuva média de cada mês, total anual e quadra chuvosa (1991–2020).' },
      { icon: 'swap-vertical-outline', title: 'Anomalias', text: 'Qualquer ano comparado à normal, mês a mês, com classificação por quintis.' },
      { icon: 'trending-up-outline', title: 'Tendência', text: 'Mann-Kendall e declive de Sen em índices anuais (ETCCDI).' },
      { icon: 'thunderstorm-outline', title: 'Extremos', text: 'Percentis P95/P99, R20mm, Rx1day, maior veranico e anos mais secos e chuvosos.' },
    ],
    cta: { label: 'Ver a chuva recente no Monitoramento', href: '/', icon: 'rainy-outline' },
  },
};

/** Conteúdo do Monitoramento antes de escolher um município. */
export function HomeEmptyState({ variant = 'rain', favorites, recents, onSelect, onClearRecents }: Props) {
  const content = CONTENT[variant];
  const summaries = useFavoriteSummaries(favorites);
  const [resolving, setResolving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recentOnly = recents.filter((r) => !favorites.some((f) => f.id === r.id));

  const pickSuggestion = async (name: string, state: string) => {
    setResolving(name);
    setError(null);
    try {
      const city = await resolveCity(name, state);
      if (city) onSelect(city);
      else setError(`Não encontrei ${name}. Tente pela busca.`);
    } catch {
      setError('Sem conexão para buscar o município.');
    } finally {
      setResolving(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.intro}>
        <Text style={styles.title}>{content.title}</Text>
        <Text style={styles.subtitle}>{content.subtitle}</Text>
      </View>

      <OverviewMapCard favorites={favorites} onSelectCity={onSelect} onSelectSuggestion={pickSuggestion} />
      {error && <Text style={styles.error}>{error}</Text>}

      {favorites.length > 0 && (
        <View style={styles.section}>
          <SectionHeader icon="star" title="Seus favoritos" hint="chuva dos últimos 7 dias" />
          <View style={styles.grid}>
            {favorites.map((f) => {
              const s = summaries[f.id];
              return (
                <PressableScale haptic key={f.id} onPress={() => onSelect(f)} style={({ pressed }) => [styles.favCard, pressed && styles.pressed]}>
                  <Text style={styles.favName} numberOfLines={1}>
                    {f.name}
                  </Text>
                  <Text style={styles.favState} numberOfLines={1}>
                    {f.admin1 ?? ''}
                  </Text>
                  {!s ? (
                    <ActivityIndicator color={colors.rain} style={styles.favLoader} />
                  ) : s === 'error' ? (
                    <Text style={styles.favDetail}>sem dados</Text>
                  ) : (
                    <>
                      <Text style={styles.favTotal}>{formatMm(s.total)}</Text>
                      <Text style={styles.favDetail}>
                        {s.rainyDays} {s.rainyDays === 1 ? 'dia' : 'dias'} com chuva
                      </Text>
                    </>
                  )}
                </PressableScale>
              );
            })}
          </View>
        </View>
      )}

      {recentOnly.length > 0 && (
        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <SectionHeader icon="time-outline" title="Pesquisados recentemente" />
            <Pressable onPress={onClearRecents} hitSlop={8}>
              <Text style={styles.link}>Limpar</Text>
            </Pressable>
          </View>
          <View style={styles.chips}>
            {recentOnly.map((c) => (
              <PressableScale haptic scaleTo={0.94} key={c.id} onPress={() => onSelect(c)} style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
                <Text style={styles.chipText}>
                  {c.name}
                  {c.admin1 ? <Text style={styles.chipUf}> · {c.admin1}</Text> : null}
                </Text>
              </PressableScale>
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <SectionHeader icon="sunny-outline" title="Municípios do semiárido" hint="sugestões para começar" />
        <View style={styles.chips}>
          {SEMIARID_SUGGESTIONS.map((s) => (
            <PressableScale haptic
              key={`${s.name}-${s.uf}`}
              onPress={() => pickSuggestion(s.name, s.state)}
              disabled={resolving !== null}
              style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
            >
              {resolving === s.name ? (
                <ActivityIndicator color={colors.rain} size="small" />
              ) : (
                <Text style={styles.chipText}>
                  {s.name}
                  <Text style={styles.chipUf}> · {s.uf}</Text>
                </Text>
              )}
            </PressableScale>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader icon="compass-outline" title="O que você pode fazer" />
        <View style={styles.grid}>
          {content.features.map((f) => (
            <View key={f.title} style={styles.feature}>
              <Ionicons name={f.icon} size={20} color={colors.rain} />
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>
        <Pressable onPress={() => router.push(content.cta.href)} style={({ pressed }) => [styles.cta, pressed && styles.pressed]}>
          <Ionicons name={content.cta.icon} size={16} color={colors.rainText} />
          <Text style={styles.link}>{content.cta.label}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SectionHeader({ icon, title, hint }: { icon: keyof typeof Ionicons.glyphMap; title: string; hint?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Ionicons name={icon} size={16} color={colors.rain} />
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint && <Text style={styles.sectionHint}>· {hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 24, marginTop: 8 },
  intro: { gap: 6 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sectionHint: { color: colors.textMuted, fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  favCard: { flexGrow: 1, flexBasis: 150, maxWidth: 260, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 12, gap: 2 },
  favName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  favState: { color: colors.textMuted, fontSize: 11 },
  favTotal: { color: colors.text, fontSize: 22, fontWeight: '700', marginTop: 6, fontVariant: ['tabular-nums'] },
  favDetail: { color: colors.textMuted, fontSize: 12 },
  favLoader: { alignSelf: 'flex-start', marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 34, justifyContent: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  chipText: { color: colors.text, fontSize: 13 },
  chipUf: { color: colors.textMuted },
  pressed: { backgroundColor: colors.surfaceAlt },
  feature: { flexGrow: 1, flexBasis: 220, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14, gap: 4 },
  featureTitle: { color: colors.text, fontWeight: '600', marginTop: 4 },
  featureText: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 6 },
  link: { color: colors.rainText, fontSize: 13, fontWeight: '600' },
  error: { color: colors.error, fontSize: 12 },
});

import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { City } from '../api/types';
import { cityLabel } from '../domain/cities';
import { formatMm } from '../domain/rain';
import { useFavoriteSummaries } from '../hooks/useFavoriteSummaries';
import { useFavorites } from '../hooks/useFavorites';
import { useSelectedCity } from '../state/SelectedCityContext';
import { PageContainer } from '../components/PageContainer';
import { PressableScale } from '../components/motion/PressableScale';
import { colors } from '../theme';

/** Panorama das cidades salvas: chuva dos últimos 7 dias de cada uma. */
export function FavoritesScreen() {
  const { favorites, toggleFavorite, error } = useFavorites();
  const { setCity } = useSelectedCity();
  const summaries = useFavoriteSummaries(favorites);

  const open = (city: City) => {
    setCity(city);
    router.navigate('/');
  };

  if (favorites.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Nenhum favorito ainda</Text>
        <Text style={styles.emptyText}>
          Na aba Monitoramento, toque na estrela ☆ ao lado do nome do município para acompanhá-lo aqui.
        </Text>
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <PageContainer style={styles.page}>
        <Text style={styles.caption}>Chuva acumulada nos últimos 7 dias (modelo best match)</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        {favorites.map((city) => {
          const s = summaries[city.id];
          return (
            <PressableScale haptic key={city.id} onPress={() => open(city)} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
              <View style={styles.cardMain}>
                <Text style={styles.cityName}>{cityLabel(city)}</Text>
                {!s && <ActivityIndicator color={colors.rain} style={styles.loader} />}
                {s === 'error' && <Text style={styles.error}>Falha ao carregar</Text>}
                {s && s !== 'error' && (
                  <Text style={styles.detail}>
                    <Text style={styles.total}>{formatMm(s.total)}</Text> · {s.rainyDays}{' '}
                    {s.rainyDays === 1 ? 'dia' : 'dias'} com chuva
                  </Text>
                )}
              </View>
              <Pressable
                onPress={() => toggleFavorite(city)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Remover ${city.name} dos favoritos`}
              >
                <Text style={styles.star}>★</Text>
              </Pressable>
            </PressableScale>
          );
        })}
      </PageContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  page: { gap: 10 },
  caption: { color: colors.textMuted, fontSize: 12, marginBottom: 4 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, gap: 12 },
  cardPressed: { backgroundColor: colors.surfaceAlt },
  cardMain: { flex: 1, gap: 4 },
  cityName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  detail: { color: colors.textMuted, fontSize: 13 },
  total: { color: colors.text, fontWeight: '700' },
  loader: { alignSelf: 'flex-start' },
  star: { color: colors.highlight, fontSize: 24 },
  empty: { flex: 1, justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  error: { color: colors.error },
});

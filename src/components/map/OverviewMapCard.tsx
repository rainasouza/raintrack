import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { City } from '../../api/types';
import { SEMIARID_SUGGESTIONS } from '../../domain/suggestions';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { colors } from '../../theme';
import { LeafletMap } from './LeafletMap';
import type { MapData, MapMessage } from './mapHtml';

type Props = {
  favorites: City[];
  onSelectCity: (city: City) => void;
  onSelectSuggestion: (name: string, state: string) => void;
};

/** Mapa de visão geral: favoritos e municípios sugeridos, tocáveis. */
export function OverviewMapCard({ favorites, onSelectCity, onSelectSuggestion }: Props) {
  const height = useBreakpoint() === 'wide' ? 320 : 220;

  const data = useMemo<MapData>(
    () => ({
      labels: true,
      points: [
        ...SEMIARID_SUGGESTIONS.filter((s) => !favorites.some((f) => f.name === s.name && f.admin1 === s.state)).map((s) => ({
          id: `s:${s.name}|${s.state}`,
          lat: s.lat,
          lon: s.lon,
          label: `${s.name} · ${s.uf}`,
          kind: 'suggestion' as const,
        })),
        ...favorites.map((f) => ({ id: `f:${f.id}`, lat: f.latitude, lon: f.longitude, label: `★ ${f.name}`, kind: 'favorite' as const })),
      ],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [favorites.map((f) => f.id).join(',')],
  );

  const handle = (msg: MapMessage) => {
    if (msg.id.startsWith('f:')) {
      const fav = favorites.find((f) => `f:${f.id}` === msg.id);
      if (fav) onSelectCity(fav);
    } else if (msg.id.startsWith('s:')) {
      const [name, state] = msg.id.slice(2).split('|');
      onSelectSuggestion(name, state);
    }
  };

  return (
    <View style={styles.card}>
      <LeafletMap data={data} onMessage={handle} style={[styles.map, { height }]} />
      <View style={styles.legend}>
        {favorites.length > 0 && (
          <Text style={styles.legendItem}>
            <Text style={{ color: colors.highlight }}>●</Text> seus favoritos
          </Text>
        )}
        <Text style={styles.legendItem}>
          <Text style={{ color: colors.rain }}>○</Text> municípios sugeridos
        </Text>
        <Text style={styles.legendItem}>Toque num ponto para consultar.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 12, gap: 8 },
  map: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.bg },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  legendItem: { color: colors.textMuted, fontSize: 12 },
});

import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { QueryMeta } from '../../api/rain';
import type { City } from '../../api/types';
import { gridCellFor } from '../../domain/geo';
import { modelInfo } from '../../domain/models';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { colors } from '../../theme';
import { formatNumber } from '../chartUtils';
import { LeafletMap } from './LeafletMap';
import type { MapData, MapMessage } from './mapHtml';

type Props = { city: City; meta: QueryMeta; favorites: City[]; onSelect: (city: City) => void };

/**
 * Onde está o dado: o município, a célula de grade do modelo (área que o valor
 * representa) e os favoritos ao redor (tocáveis).
 */
export function CityMapCard({ city, meta, favorites, onSelect }: Props) {
  const height = useBreakpoint() === 'wide' ? 320 : 220;
  const cell = gridCellFor(meta, city.latitude, city.longitude);

  const data = useMemo<MapData>(
    () => ({
      cell: { lat: cell.lat, lon: cell.lon, half: cell.half, label: `Célula de grade ${modelInfo(meta.model).name}: ${cell.label}` },
      points: [
        { id: String(city.id), lat: city.latitude, lon: city.longitude, label: city.name, kind: 'city' as const },
        ...favorites
          .filter((f) => f.id !== city.id)
          .map((f) => ({ id: String(f.id), lat: f.latitude, lon: f.longitude, label: `★ ${f.name}`, kind: 'favorite' as const })),
      ],
    }),
    // Recria o mapa só quando muda o que aparece nele.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [city.id, meta.model, cell.lat, cell.lon, favorites.map((f) => f.id).join(',')],
  );

  const handle = (msg: MapMessage) => {
    const fav = favorites.find((f) => String(f.id) === msg.id);
    if (fav) onSelect(fav);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Localização e área representada</Text>
      <LeafletMap data={data} onMessage={handle} style={[styles.map, { height }]} />
      <View style={styles.legend}>
        <Text style={styles.legendItem}>
          <Text style={{ color: colors.rain }}>●</Text> {city.name}
        </Text>
        <Text style={styles.legendItem}>
          <Text style={{ color: colors.rain }}>▢</Text> célula de grade {cell.approx ? '(aproximada) ' : ''}· {cell.label}
        </Text>
        {favorites.some((f) => f.id !== city.id) && (
          <Text style={styles.legendItem}>
            <Text style={{ color: colors.highlight }}>●</Text> favoritos (toque para abrir)
          </Text>
        )}
      </View>
      <Text style={styles.note}>
        O valor é a média da célula (o quadrado), não de um ponto. O centro da célula fica a{' '}
        <Text style={styles.strong}>{formatNumber(cell.distanceKm, 1)} km</Text> do centro do município, a{' '}
        {formatNumber(meta.elevation, 0)} m de altitude.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  title: { color: colors.text, fontWeight: '600' },
  map: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.bg },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  legendItem: { color: colors.textMuted, fontSize: 12 },
  note: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  strong: { color: colors.text, fontWeight: '600' },
});

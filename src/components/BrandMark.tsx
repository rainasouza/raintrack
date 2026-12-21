import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

const mark = require('../../assets/brand-mark.png');

/** Símbolo (nuvem com gotas) + nome. `size` é a altura do símbolo. */
export function BrandMark({ size = 32, showName = true }: { size?: number; showName?: boolean }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="RainTrack">
      <Image source={mark} style={{ width: size, height: size }} resizeMode="contain" />
      {showName && <Text style={[styles.name, { fontSize: Math.round(size * 0.62) }]}>RainTrack</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.text, fontWeight: '800', letterSpacing: -0.3 },
  title: { color: colors.text, fontWeight: '700', letterSpacing: -0.3, flexShrink: 1 },
});

/** Título de cabeçalho com o símbolo à esquerda: usado em todas as telas no celular. */
export function HeaderTitle({ title, size = 26, fontSize = 20 }: { title: string; size?: number; fontSize?: number }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel={title}>
      <Image source={mark} style={{ width: size, height: size }} resizeMode="contain" accessibilityElementsHidden />
      <Text style={[styles.title, { fontSize }]} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

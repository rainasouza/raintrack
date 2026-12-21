import Constants from 'expo-constants';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BrandMark } from '../components/BrandMark';
import { PageContainer } from '../components/PageContainer';
import { colors, palette } from '../theme';

const version = Constants.expoConfig?.version ?? '1.0.0';

export function AboutScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <PageContainer style={styles.page}>
        <View style={styles.hero}>
          <BrandMark size={64} />
          <Text style={styles.tagline}>Quanto choveu, onde e quando, em um olhar.</Text>
          <View style={styles.swatches} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {[palette.slate, palette.sage, palette.cream, palette.amber].map((c) => (
              <View key={c} style={[styles.swatch, { backgroundColor: c }]} />
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Como nasceu</Text>
          <Text style={styles.text}>
            O RainTrack nasceu como apoio ao mestrado de um grande amigo. O que começou como uma ferramenta
            para uma pesquisa virou um aplicativo para qualquer pessoa que queira saber quanto choveu, onde e
            quando.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Quem fez</Text>
          <View style={styles.author}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>R</Text>
            </View>
            <View style={styles.authorText}>
              <Text style={styles.authorName}>Raína Souza</Text>
              <Text style={styles.muted}>Criação, design e desenvolvimento</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Dados</Text>
          <Text style={styles.text}>
            Precipitação e variáveis agrícolas vêm da Open-Meteo, a partir de reanálises e modelos
            meteorológicos, com séries desde 1940.
          </Text>
          <Pressable onPress={() => Linking.openURL('https://open-meteo.com/')} hitSlop={8}>
            <Text style={styles.link}>open-meteo.com</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>RainTrack {version}</Text>
      </PageContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  page: { gap: 14 },
  hero: { alignItems: 'center', gap: 14, paddingVertical: 24 },
  tagline: { color: colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center', maxWidth: 360, lineHeight: 26 },
  swatches: { flexDirection: 'row', gap: 6 },
  swatch: { width: 28, height: 8, borderRadius: 4 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  muted: { color: colors.textMuted, fontSize: 13 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  authorText: { flex: 1, gap: 2 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.rain, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.onPrimary, fontSize: 18, fontWeight: '800' },
  authorName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  link: { color: colors.rainText, fontSize: 14, textDecorationLine: 'underline' },
  footer: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 8 },
});

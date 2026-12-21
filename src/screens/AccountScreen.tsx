import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { LayoutAnimation, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { PageContainer } from '../components/PageContainer';
import { LICENSE_TEXT, MODELS, OPEN_METEO_CITATION } from '../domain/models';
import { RAIN_THRESHOLD_MM } from '../domain/stats';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { useResearchSettings } from '../state/ResearchSettingsContext';
import { colors } from '../theme';

type IconName = keyof typeof Ionicons.glyphMap;

/** Bloco que abre e fecha com animação. Começa aberto em telas largas. */
function Section({ title, icon, initiallyOpen, children }: { title: string; icon: IconName; initiallyOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(initiallyOpen);
  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => !o);
  };
  return (
    <View style={styles.card}>
      <Pressable onPress={toggle} style={styles.rowHeader} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Ionicons name={icon} size={20} color={colors.rain} />
        <Text style={styles.rowTitle}>{title}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </Pressable>
      {open && <View style={styles.sectionBody}>{children}</View>}
    </View>
  );
}

export function AccountScreen() {
  const { user, signOut } = useAuth();
  const { model, setModel } = useResearchSettings();
  const wide = useBreakpoint() === 'wide';

  const email = user?.email ?? '';
  const initial = (email[0] ?? '?').toUpperCase();

  const models = (
    <View style={styles.group}>
      <Text style={styles.sectionTitle}>Modelo de dados</Text>
      <Text style={styles.help}>
        Usado nas consultas diárias e registrado em cada exportação. Para séries longas e comparáveis entre anos,
        prefira um modelo único (ERA5 ou ERA5-Land).
      </Text>
      {MODELS.map((m) => {
        const active = m.id === model;
        return (
          <Pressable
            key={m.id}
            onPress={() => setModel(m.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && styles.pressed]}
          >
            <Ionicons
              name={active ? 'radio-button-on' : 'radio-button-off'}
              size={22}
              color={active ? colors.rain : colors.textMuted}
            />
            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>{m.name}</Text>
              <Text style={styles.optionMeta}>
                {m.resolution} · {m.coverage}
              </Text>
              <Text style={styles.optionNote}>{m.note}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  const info = (
    <View style={styles.group}>
      <Section title="Metodologia" icon="flask-outline" initiallyOpen={wide}>
        <Text style={styles.text}>
          • Variável: precipitation_sum (mm/dia), soma de chuva, aguaceiros e neve em equivalente de água.
        </Text>
        <Text style={styles.text}>• Dia chuvoso: precipitação ≥ {RAIN_THRESHOLD_MM} mm. Dia seco: abaixo disso.</Text>
        <Text style={styles.text}>• O dia corrente é excluído (incompleto). Datas no fuso local do município.</Text>
        <Text style={styles.text}>• Dias sem dado não entram na média nem nas sequências secas.</Text>
        <Text style={styles.text}>• Últimas 24 h: série horária do endpoint de previsão (best match).</Text>
      </Section>

      <Section title="Fonte e citação" icon="document-text-outline" initiallyOpen={wide}>
        <Text style={styles.citation} selectable>
          {OPEN_METEO_CITATION}
        </Text>
        <Text style={styles.help}>{LICENSE_TEXT}</Text>
        <Pressable onPress={() => Linking.openURL('https://open-meteo.com/en/docs/historical-weather-api')} hitSlop={8}>
          <Text style={styles.link}>Documentação da API histórica</Text>
        </Pressable>
      </Section>

      <Pressable
        onPress={() => router.push('/sobre')}
        style={({ pressed }) => [styles.card, styles.rowHeader, pressed && styles.pressed]}
        accessibilityRole="link"
      >
        <Ionicons name="information-circle-outline" size={20} color={colors.rain} />
        <Text style={styles.rowTitle}>Sobre o RainTrack</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>

      <Pressable onPress={signOut} style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}>
        <Ionicons name="log-out-outline" size={18} color={colors.error} />
        <Text style={styles.signOutText}>Sair da conta</Text>
      </Pressable>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <PageContainer style={styles.page}>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={styles.muted}>Conectado como</Text>
            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>

        {wide ? (
          <View style={styles.columns}>
            <View style={styles.mainCol}>{models}</View>
            <View style={styles.sideCol}>{info}</View>
          </View>
        ) : (
          <>
            {models}
            {info}
          </>
        )}
      </PageContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  page: { gap: 20 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  mainCol: { flex: 3, minWidth: 0 },
  sideCol: { flex: 2, minWidth: 0 },
  group: { gap: 10 },

  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.rain, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.onPrimary, fontSize: 22, fontWeight: '800' },
  profileText: { flex: 1, minWidth: 0, gap: 2 },
  email: { color: colors.text, fontSize: 17, fontWeight: '600' },
  muted: { color: colors.textMuted, fontSize: 13 },

  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  help: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  optionActive: { borderColor: colors.rain, backgroundColor: colors.surfaceAlt },
  optionText: { flex: 1, gap: 3 },
  optionTitle: { color: colors.text, fontWeight: '600', fontSize: 15 },
  optionMeta: { color: colors.rainText, fontSize: 13 },
  optionNote: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  pressed: { opacity: 0.75 },

  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
  sectionBody: { gap: 6, marginTop: 12 },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  citation: { color: colors.text, fontSize: 13, lineHeight: 19 },
  link: { color: colors.rainText, textDecorationLine: 'underline', fontSize: 14 },

  signOut: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 6,
  },
  signOutText: { color: colors.error, fontWeight: '600', fontSize: 15 },
});

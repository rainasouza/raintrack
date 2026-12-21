import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

/** Mostrada quando o .env.local com as chaves do Firebase ainda não existe. */
export function SetupScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase não configurado</Text>
      <Text style={styles.text}>
        Copie o arquivo .env.example para .env.local, preencha com a configuração do seu projeto
        Firebase e reinicie o servidor (npx expo start).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 12 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  text: { color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
});

import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { saveTextFile } from '../lib/saveTextFile';
import { colors } from '../theme';

type Props = {
  label?: string;
  fileName: string;
  /** Gera o conteúdo só no clique (evita montar CSVs grandes a cada render). */
  build: () => string;
};

export function ExportButton({ label = 'Exportar CSV', fileName, build }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await saveTextFile(fileName, build(), 'text/csv');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível exportar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Pressable onPress={run} disabled={busy} style={({ pressed }) => [styles.button, (pressed || busy) && { opacity: 0.7 }]}>
        {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.text}>⤓ {label}</Text>}
      </Pressable>
      <Text style={styles.hint}>{fileName}</Text>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  button: { backgroundColor: colors.rain, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  text: { color: colors.onPrimary, fontWeight: '700' },
  hint: { color: colors.textMuted, fontSize: 11, textAlign: 'center' },
  error: { color: colors.error, textAlign: 'center' },
});

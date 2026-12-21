import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { QueryMeta } from '../api/rain';
import { LICENSE_TEXT, modelInfo, OPEN_METEO_CITATION } from '../domain/models';
import { colors } from '../theme';

/**
 * Fonte e metodologia da consulta exibida. Atende à exigência de atribuição da
 * licença CC BY 4.0 (link para Open-Meteo junto aos dados) e dá ao pesquisador
 * o que é preciso para citar e reproduzir.
 */
export function SourceCard({ meta }: { meta: QueryMeta }) {
  const [open, setOpen] = useState(false);
  const model = modelInfo(meta.model);
  const distanceNote = `${meta.gridLatitude.toFixed(4)}, ${meta.gridLongitude.toFixed(4)} · ${meta.elevation} m`;

  return (
    <View style={styles.card}>
      <Pressable onPress={() => setOpen((o) => !o)}>
        <Text style={styles.title}>{open ? '▾' : '▸'} Fonte e metodologia</Text>
        <Text style={styles.summary}>
          {model.name} · célula de grade {distanceNote}
        </Text>
      </Pressable>

      {open && (
        <View style={styles.body}>
          <Row label="Modelo" value={`${meta.model} (${model.resolution}, ${model.coverage})`} />
          <Text style={styles.note}>{model.note}</Text>
          <Row label="Célula de grade" value={distanceNote} />
          <Row label="Fuso horário" value={meta.timezone} />
          <Row label="Consultado em" value={new Date(meta.retrievedAt).toLocaleString('pt-BR')} />
          <Row label="Consulta (reprodutível)" value={meta.requestUrl} selectable />

          <Text style={styles.section}>Como citar</Text>
          <Text style={styles.citation} selectable>
            {OPEN_METEO_CITATION}
          </Text>
          {model.citations.map((c) => (
            <Text key={c} style={styles.citation} selectable>
              {c}
            </Text>
          ))}

          <Text style={styles.section}>Limitações</Text>
          <Text style={styles.note}>
            Valores estimados por reanálise/modelo numérico para uma célula de grade, não medição de
            pluviômetro. Chuvas convectivas localizadas podem ser subestimadas. Para validação, compare
            com estações da AESA, INMET ou CEMADEN.
          </Text>
          <Text style={styles.note}>{LICENSE_TEXT}</Text>
        </View>
      )}

      <Pressable onPress={() => Linking.openURL('https://open-meteo.com/')}>
        <Text style={styles.link}>Weather data by Open-Meteo.com</Text>
      </Pressable>
    </View>
  );
}

function Row({ label, value, selectable }: { label: string; value: string; selectable?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} selectable={selectable}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  title: { color: colors.rainText, fontWeight: '600' },
  summary: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  body: { gap: 8, marginTop: 4 },
  row: { gap: 2 },
  rowLabel: { color: colors.textMuted, fontSize: 12 },
  rowValue: { color: colors.text, fontSize: 13 },
  section: { color: colors.text, fontWeight: '600', marginTop: 6 },
  citation: { color: colors.text, fontSize: 12, lineHeight: 17 },
  note: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  link: { color: colors.rainText, fontSize: 12, textDecorationLine: 'underline' },
});

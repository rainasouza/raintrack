import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { searchCities } from '../api/geocoding';
import type { City } from '../api/types';
import { cityLabel, rankCities } from '../domain/cities';
import { colors } from '../theme';

type Props = {
  onSelect: (city: City) => void;
};

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 350;

export function CitySearch({ onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setError(null);
      return;
    }

    // Debounce + cancelamento: só busca quando o usuário para de digitar,
    // e descarta respostas de buscas antigas que chegarem atrasadas.
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const found = await searchCities(trimmed, controller.signal);
        setResults(rankCities(found, trimmed));
      } catch (e) {
        if (!controller.signal.aborted) setError('Não foi possível buscar cidades.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSelect = (city: City) => {
    onSelect(city);
    setQuery('');
    setResults([]);
  };

  const showEmpty = !loading && !error && query.trim().length >= MIN_QUERY_LENGTH && results.length === 0;

  return (
    <View>
      <View style={styles.inputRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Pesquisar cidade..."
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCorrect={false}
          returnKeyType="search"
        />
        {loading && <ActivityIndicator color={colors.rain} style={styles.spinner} />}
      </View>

      {error && <Text style={styles.error}>{error}</Text>}
      {showEmpty && <Text style={styles.hint}>Nenhuma cidade encontrada.</Text>}

      {results.length > 0 && (
        <View style={styles.list}>
          {results.map((city) => (
            <Pressable
              key={city.id}
              onPress={() => handleSelect(city)}
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            >
              <Text style={styles.itemTitle}>{cityLabel(city)}</Text>
              {city.admin2 && city.admin2 !== city.name && (
                <Text style={styles.itemSub}>Município de {city.admin2}</Text>
              )}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 16,
  },
  spinner: { position: 'absolute', right: 14 },
  list: {
    marginTop: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderColor: colors.border,
    borderWidth: 1,
    overflow: 'hidden',
  },
  item: { paddingHorizontal: 16, paddingVertical: 12, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
  itemPressed: { backgroundColor: colors.surfaceAlt },
  itemTitle: { color: colors.text, fontSize: 15 },
  itemSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  error: { color: colors.error, marginTop: 8 },
  hint: { color: colors.textMuted, marginTop: 8 },
});

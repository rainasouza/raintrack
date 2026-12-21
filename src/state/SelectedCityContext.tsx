import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { City } from '../api/types';

const RECENTS_KEY = 'raintrack:recent-cities';
const MAX_RECENTS = 6;

/**
 * Cidade em foco, compartilhada entre as abas (ex.: tocar num favorito abre o Monitoramento),
 * e o histórico das últimas cidades abertas, salvo no aparelho.
 */
type Value = {
  city: City | null;
  setCity: (city: City | null) => void;
  recents: City[];
  clearRecents: () => void;
};

const SelectedCityContext = createContext<Value | null>(null);

export function SelectedCityProvider({ children }: { children: ReactNode }) {
  const [city, setCityState] = useState<City | null>(null);
  const [recents, setRecents] = useState<City[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(RECENTS_KEY)
      .then((raw) => raw && setRecents(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  const setCity = (next: City | null) => {
    setCityState(next);
    if (!next) return;
    setRecents((prev) => {
      const list = [next, ...prev.filter((c) => c.id !== next.id)].slice(0, MAX_RECENTS);
      AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(list)).catch(() => {});
      return list;
    });
  };

  const clearRecents = () => {
    setRecents([]);
    AsyncStorage.removeItem(RECENTS_KEY).catch(() => {});
  };

  return (
    <SelectedCityContext.Provider value={{ city, setCity, recents, clearRecents }}>{children}</SelectedCityContext.Provider>
  );
}

export function useSelectedCity(): Value {
  const ctx = useContext(SelectedCityContext);
  if (!ctx) throw new Error('useSelectedCity precisa estar dentro de <SelectedCityProvider>.');
  return ctx;
}

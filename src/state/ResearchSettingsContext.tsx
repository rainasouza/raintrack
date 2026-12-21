import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { MODELS, type ModelId } from '../domain/models';

const STORAGE_KEY = 'raintrack:model';

type Value = { model: ModelId; setModel: (model: ModelId) => void };

const ResearchSettingsContext = createContext<Value | null>(null);

/** Preferências de pesquisa (por enquanto, o modelo de dados), salvas no aparelho. */
export function ResearchSettingsProvider({ children }: { children: ReactNode }) {
  const [model, setModelState] = useState<ModelId>('best_match');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved && MODELS.some((m) => m.id === saved)) setModelState(saved as ModelId);
      })
      .catch(() => {});
  }, []);

  const setModel = (m: ModelId) => {
    setModelState(m);
    AsyncStorage.setItem(STORAGE_KEY, m).catch(() => {});
  };

  return <ResearchSettingsContext.Provider value={{ model, setModel }}>{children}</ResearchSettingsContext.Provider>;
}

export function useResearchSettings(): Value {
  const ctx = useContext(ResearchSettingsContext);
  if (!ctx) throw new Error('useResearchSettings precisa estar dentro de <ResearchSettingsProvider>.');
  return ctx;
}

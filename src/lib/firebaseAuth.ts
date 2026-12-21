// Versão web: o Metro escolhe este arquivo no navegador.
import type { FirebaseApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, initializeAuth, type Auth } from 'firebase/auth';

export function createAuth(app: FirebaseApp): Auth {
  try {
    return initializeAuth(app, { persistence: browserLocalPersistence });
  } catch {
    // Já inicializado (Fast Refresh).
    return getAuth(app);
  }
}

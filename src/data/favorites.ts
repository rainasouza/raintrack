import { collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import type { City } from '../api/types';
import { db } from '../lib/firebase';

/**
 * Estrutura no Firestore:  users/{uid}/favorites/{cityId}
 * O id do documento é o id da cidade no GeoNames, então favoritar duas vezes
 * apenas sobrescreve o mesmo documento (sem duplicatas).
 */
function favoritesRef(uid: string) {
  if (!db) throw new Error('Firebase não configurado.');
  return collection(db, 'users', uid, 'favorites');
}

/** Escuta os favoritos em tempo real. Devolve a função para parar de escutar. */
export function subscribeFavorites(
  uid: string,
  onChange: (cities: City[]) => void,
  onError: (error: Error) => void,
): () => void {
  const q = query(favoritesRef(uid), orderBy('addedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((d) => (d.data() as { city: City }).city)),
    onError,
  );
}

export async function addFavorite(uid: string, city: City): Promise<void> {
  // Salva só os campos necessários para reabrir a cidade sem buscar de novo.
  const { id, name, latitude, longitude, admin1, admin2, timezone } = city;
  const stored: City = { id, name, latitude, longitude, timezone };
  if (admin1) stored.admin1 = admin1;
  if (admin2) stored.admin2 = admin2;
  await setDoc(doc(favoritesRef(uid), String(id)), { city: stored, addedAt: serverTimestamp() });
}

export async function removeFavorite(uid: string, cityId: number): Promise<void> {
  await deleteDoc(doc(favoritesRef(uid), String(cityId)));
}

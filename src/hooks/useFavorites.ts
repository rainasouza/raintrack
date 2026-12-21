import { useEffect, useState } from 'react';
import type { City } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { addFavorite, removeFavorite, subscribeFavorites } from '../data/favorites';

export function useFavorites() {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<City[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setFavorites([]);
      return;
    }
    return subscribeFavorites(
      user.uid,
      (cities) => {
        setFavorites(cities);
        setError(null);
      },
      () => setError('Não foi possível carregar os favoritos.'),
    );
  }, [user]);

  const isFavorite = (city: City) => favorites.some((f) => f.id === city.id);

  const toggleFavorite = async (city: City) => {
    if (!user) return;
    try {
      if (isFavorite(city)) await removeFavorite(user.uid, city.id);
      else await addFavorite(user.uid, city);
    } catch {
      setError('Não foi possível salvar o favorito.');
    }
  };

  return { favorites, isFavorite, toggleFavorite, error };
}

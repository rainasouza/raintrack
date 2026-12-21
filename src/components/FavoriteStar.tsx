import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import { colors } from '../theme';
import { tap } from './motion/haptics';
import { nativeDriver, useReducedMotion } from './motion/useReducedMotion';

/** Estrela de favorito: pulsa ao marcar e vibra de leve no celular. */
export function FavoriteStar({ active, onToggle, size = 28 }: { active: boolean; onToggle: () => void; size?: number }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced || !active) return;
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, useNativeDriver: nativeDriver, speed: 14, bounciness: 14 }).start();
  }, [active, reduced, scale]);

  return (
    <Pressable
      onPress={() => {
        tap(active ? 'light' : 'success');
        onToggle();
      }}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={active ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
      accessibilityState={{ selected: active }}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={active ? 'star' : 'star-outline'} size={size} color={active ? colors.highlight : colors.textMuted} />
      </Animated.View>
    </Pressable>
  );
}

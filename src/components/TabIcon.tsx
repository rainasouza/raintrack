import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { colors } from '../theme';

type IconName = keyof typeof Ionicons.glyphMap;

type Props = {
  /** Nome base do Ionicons, sem sufixo: 'rainy' vira 'rainy' (ativo) e 'rainy-outline' (inativo). */
  name: string;
  focused: boolean;
  color: string;
  size: number;
  /** Pílula sálvia atrás do ícone ativo (barra inferior). Na barra lateral o item inteiro já é destacado. */
  pill?: boolean;
};

/** Ícone de aba com troca contorno → preenchido e uma pílula que entra com mola. */
export function TabIcon({ name, focused, color, size, pill = true }: Props) {
  const progress = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: focused ? 1 : 0,
      useNativeDriver: true,
      speed: 18,
      bounciness: 8,
    }).start();
  }, [focused, progress]);

  const icon = (focused ? name : `${name}-outline`) as IconName;

  if (!pill) return <Ionicons name={icon} color={color} size={size} />;

  return (
    <Animated.View style={styles.wrap}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.pill,
          { opacity: progress, transform: [{ scaleX: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] },
        ]}
      />
      <Animated.View
        style={{ transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}
      >
        <Ionicons name={icon} color={focused ? colors.onPrimary : color} size={size - 2} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 56, height: 30, alignItems: 'center', justifyContent: 'center' },
  pill: { borderRadius: 15, backgroundColor: colors.rain },
});

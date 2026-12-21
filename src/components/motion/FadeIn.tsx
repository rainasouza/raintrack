import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import { nativeDriver, useReducedMotion } from './useReducedMotion';

type Props = { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> };

/**
 * Entra com opacidade e um leve deslize para cima. Anima só ao montar: para repetir,
 * mude a `key` do bloco (ex.: cidade + período). Com "reduzir movimento", aparece direto.
 */
export function FadeIn({ children, delay = 0, style }: Props) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.timing(v, { toValue: 1, duration: 320, delay, useNativeDriver: nativeDriver });
    anim.start();
    return () => anim.stop();
  }, [v, delay]);

  if (reduced) return <Animated.View style={style}>{children}</Animated.View>;

  return (
    <Animated.View
      style={[
        style,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

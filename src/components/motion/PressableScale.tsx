import { useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { tap } from './haptics';
import { nativeDriver, useReducedMotion } from './useReducedMotion';

type Props = Omit<PressableProps, 'style'> & {
  /** Estilo estático ou função ({ pressed }) => estilo, como no Pressable. */
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
  /** Escala ao pressionar. 0.97 para cartões, 0.94 para chips pequenos. */
  scaleTo?: number;
  /** Vibração leve ao tocar (só no celular). */
  haptic?: boolean;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable que afunda levemente com mola. O estilo (inclusive flexBasis/largura de grade)
 * fica no próprio Pressable, então o layout é o mesmo de um Pressable comum.
 */
export function PressableScale({ style, scaleTo = 0.97, haptic = false, onPressIn, onPressOut, onPress, children, ...rest }: Props) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);

  const to = (value: number) => {
    if (reduced) return;
    Animated.spring(scale, { toValue: value, useNativeDriver: nativeDriver, speed: 40, bounciness: value === 1 ? 6 : 0 }).start();
  };

  const resolved = typeof style === 'function' ? style({ pressed }) : style;

  return (
    <AnimatedPressable
      {...rest}
      style={[resolved, { transform: [{ scale }] }]}
      onPressIn={(e: GestureResponderEvent) => {
        setPressed(true);
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        setPressed(false);
        to(1);
        onPressOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (haptic) tap('light');
        onPress?.(e);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}

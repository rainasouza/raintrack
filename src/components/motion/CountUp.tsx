import { useEffect, useRef, useState } from 'react';
import { Animated, Text, type StyleProp, type TextStyle } from 'react-native';
import { useReducedMotion } from './useReducedMotion';

type Props = { value: number; format: (n: number) => string; style?: StyleProp<TextStyle>; duration?: number };

/**
 * Conta de 0 (ou do valor anterior) até `value`. Só visual: o texto final é sempre
 * exatamente format(value), e o leitor de tela recebe esse valor desde o início.
 */
export function CountUp({ value, format, style, duration = 700 }: Props) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  const from = useRef(0);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced || !Number.isFinite(value)) {
      setShown(value);
      return;
    }
    const start = from.current;
    anim.setValue(0);
    const id = anim.addListener(({ value: t }) => setShown(start + (value - start) * t));
    // Animação em JS: o texto muda a cada quadro, o que não roda no driver nativo.
    const a = Animated.timing(anim, { toValue: 1, duration, useNativeDriver: false });
    a.start(() => {
      setShown(value);
      from.current = value;
    });
    return () => {
      a.stop();
      anim.removeListener(id);
      from.current = value;
    };
  }, [value, reduced, duration, anim]);

  const final = format(value);
  return (
    <Text style={style} accessibilityLabel={final}>
      {shown === value ? final : format(shown)}
    </Text>
  );
}

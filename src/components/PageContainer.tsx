import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useBreakpoint } from '../hooks/useBreakpoint';

const MAX_WIDTH = { compact: undefined, medium: 760, wide: 1160 } as const;
const PADDING = { compact: 16, medium: 24, wide: 32 } as const;

/** Centraliza o conteúdo e limita a largura em telas grandes. No celular, só aplica o padding de 16. */
export function PageContainer({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const bp = useBreakpoint();
  return (
    <View style={[styles.base, { maxWidth: MAX_WIDTH[bp], padding: PADDING[bp] }, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  base: { width: '100%', alignSelf: 'center', gap: 16 },
});

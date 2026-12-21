import { useWindowDimensions } from 'react-native';

export type Breakpoint = 'compact' | 'medium' | 'wide';

/** compact < 768 ≤ medium < 1200 ≤ wide. No celular é sempre 'compact' (exceto tablets). */
export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  if (width >= 1200) return 'wide';
  if (width >= 768) return 'medium';
  return 'compact';
}

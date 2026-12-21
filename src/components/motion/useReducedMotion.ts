import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** O driver nativo não existe no react-native-web: lá a animação roda em JS. */
export const nativeDriver = Platform.OS !== 'web';

/** true quando o sistema pede "reduzir movimento". Animações devem ir direto ao estado final. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduced(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

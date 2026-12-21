import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Vibração sutil. Na web não faz nada; erros (modo economia, sem motor) são ignorados. */
export function tap(kind: 'light' | 'selection' | 'success' = 'light') {
  if (Platform.OS === 'web') return;
  const run =
    kind === 'selection'
      ? Haptics.selectionAsync()
      : kind === 'success'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  run.catch(() => {});
}

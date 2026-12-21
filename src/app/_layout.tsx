import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { isFirebaseConfigured } from '../lib/firebase';
import { LoginScreen } from '../screens/LoginScreen';
import { SetupScreen } from '../screens/SetupScreen';
import { ResearchSettingsProvider } from '../state/ResearchSettingsContext';
import { SelectedCityProvider } from '../state/SelectedCityContext';
import { colors } from '../theme';

/** Sem login, nenhuma rota é montada: o layout mostra a tela de entrada no lugar do app. */
function Gate() {
  const { user, initializing } = useAuth();

  if (!isFirebaseConfigured || initializing || !user) {
    return (
      <SafeAreaView style={styles.fill}>
        {!isFirebaseConfigured ? (
          <SetupScreen />
        ) : initializing ? (
          <ActivityIndicator color={colors.rain} style={styles.fill} />
        ) : (
          <LoginScreen />
        )}
      </SafeAreaView>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ResearchSettingsProvider>
        <SelectedCityProvider>
          <StatusBar style="light" />
          <Gate />
        </SelectedCityProvider>
      </ResearchSettingsProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
});

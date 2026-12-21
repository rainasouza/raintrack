import { Stack } from 'expo-router';
import { HeaderTitle } from '../components/BrandMark';
import { AboutScreen } from '../screens/AboutScreen';
import { colors } from '../theme';

export default function SobreRoute() {
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Sobre',
          headerTitle: () => <HeaderTitle title="Sobre" fontSize={18} />,
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '700' },
          headerBackTitle: 'Conta',
          animation: 'slide_from_right',
        }}
      />
      <AboutScreen />
    </>
  );
}

import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark, HeaderTitle } from '../../components/BrandMark';
import { TabIcon } from '../../components/TabIcon';
import { tap } from '../../components/motion/haptics';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { colors } from '../../theme';

const TABS = [
  // `short`: rótulo da barra inferior no celular (5 abas ≈ 72 px cada). O cabeçalho usa `title`.
  { name: 'index', title: 'Monitoramento', short: 'Chuva', icon: 'rainy' },
  { name: 'agro', title: 'Agrícola', icon: 'leaf' },
  { name: 'analise', title: 'Análise', icon: 'stats-chart' },
  { name: 'favoritos', title: 'Favoritos', icon: 'star' },
  { name: 'conta', title: 'Conta', icon: 'person-circle' },
] as const;

export default function TabsLayout() {
  // Celular: barra inferior (alcance do polegar). Tablet/web: barra lateral com o logo no cabeçalho.
  const side = useBreakpoint() !== 'compact';
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      // Vibração sutil ao trocar de aba (só no celular).
      screenListeners={{ tabPress: () => tap('selection') }}
      screenOptions={{
        // Transição entre abas: desliza e esmaece (nativo, sem dependências extras).
        animation: 'shift',
        sceneStyle: { backgroundColor: colors.bg },

        headerStyle: { backgroundColor: colors.bg, height: side ? 72 : undefined },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleAlign: side ? 'center' : 'left',
        headerTitleStyle: { fontSize: side ? 18 : 22, fontWeight: '700', letterSpacing: -0.3 },
        ...(side && {
          headerLeft: () => <BrandMark size={30} />,
          headerLeftContainerStyle: { paddingLeft: 24 },
        }),

        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: side ? colors.text : colors.rainText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: side ? { fontSize: 15, fontWeight: '600' } : { fontSize: 11, lineHeight: 16, fontWeight: '600', marginTop: 3 },
        ...(side
          ? {
              tabBarPosition: 'left' as const,
              tabBarVariant: 'material' as const,
              tabBarLabelPosition: 'beside-icon' as const,
              tabBarActiveBackgroundColor: colors.surface,
              tabBarStyle: { backgroundColor: colors.bg, borderRightColor: colors.border, minWidth: 220, paddingTop: 8 },
              tabBarItemStyle: { borderRadius: 12, marginHorizontal: 12, marginVertical: 2 },
            }
          : {
              tabBarStyle: {
                backgroundColor: colors.surface,
                borderTopWidth: 0,
                elevation: 0,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                // Altura explícita: ícone com pílula (32) + rótulo (16 + 3) + respiro, mais a área segura do aparelho.
                height: 76 + insets.bottom,
                paddingTop: 8,
                paddingBottom: Math.max(insets.bottom, 8),
              },
              tabBarItemStyle: { paddingVertical: 0 },
              // O contêiner padrão do ícone tem 28 px e cortava a pílula (30 px) sobre o rótulo.
              tabBarIconStyle: { width: 60, height: 32 },
            }),
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarLabel: !side && 'short' in t ? t.short : t.title,
            // Celular: símbolo em todos os cabeçalhos (na inicial, com o nome do app).
            ...(!side && {
              headerTitle: () => (t.name === 'index' ? <BrandMark size={30} /> : <HeaderTitle title={t.title} />),
            }),
            tabBarIcon: ({ color, size, focused }) => (
              <TabIcon
                name={t.icon}
                focused={focused}
                color={side && focused ? colors.rain : (color as string)}
                size={size}
                pill={!side}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

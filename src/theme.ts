/**
 * RainTrack — identidade visual
 *
 * Paleta da marca (4 cores):
 *   Ardósia  #394A51  céu nublado — base, superfícies, texto no tema claro
 *   Sálvia   #7FA99B  chuva / água — cor de ação e dados de chuva
 *   Creme    #FBF2D5  papel, luz difusa — texto no tema escuro, fundo no claro
 *   Âmbar    #FDC57B  sol entre nuvens — destaque (favorito, maior valor)
 *
 * Regras de contraste (WCAG AA):
 *   - Sálvia sobre `bg` = 4.6:1 (ok p/ texto). Sobre `surface` = 3.5:1: use
 *     `rainText` para texto pequeno dentro de cards.
 *   - Texto sobre botão sálvia/âmbar: use `onPrimary` (ardósia escura).
 */

export const palette = {
  slate: '#394A51',
  sage: '#7FA99B',
  cream: '#FBF2D5',
  amber: '#FDC57B',
} as const;

export type ThemeColors = Record<
  | 'bg' | 'surface' | 'surfaceAlt' | 'border' | 'text' | 'textMuted'
  | 'rain' | 'rainText' | 'rainDim' | 'highlight' | 'highlightSoft' | 'onPrimary' | 'error',
  string
>;

/** Tema escuro (padrão — app.json usa userInterfaceStyle "dark"). */
export const colors: ThemeColors = {
  bg: '#2B383E', // ardósia profunda
  surface: palette.slate, // cards
  surfaceAlt: '#44575F', // pressed / segmento ativo
  border: '#50646C',
  text: palette.cream,
  textMuted: '#C5CCBD', // 5.6:1 sobre surface
  rain: palette.sage, // barras, botões, ícones, links sobre bg
  rainText: '#A8CABE', // sálvia clara p/ texto pequeno sobre surface
  rainDim: '#4E6A66', // barras vazias / trilhos
  highlight: palette.amber, // favorito, dia de maior chuva
  highlightSoft: '#5A5040', // linha destacada em tabela
  onPrimary: '#2B383E', // texto sobre rain/highlight
  error: '#F4A592', // coral suave, 4.7:1 sobre surface
};

/** Tema claro — mesmas chaves, pronto para quando houver modo claro. */
export const lightColors: ThemeColors = {
  bg: palette.cream,
  surface: '#FFFAEA',
  surfaceAlt: '#F1E6C4',
  border: '#E2D6B2',
  text: palette.slate,
  textMuted: '#5C6B70', // 5:1 sobre creme
  rain: palette.sage, // gráficos/ícones; texto sálvia usar rainText
  rainText: '#4F7A6C',
  rainDim: '#CFDDD3',
  highlight: palette.amber,
  highlightSoft: '#FCE7C2',
  onPrimary: palette.slate,
  error: '#B4483A',
};

export const typography = {
  brand: { fontSize: 30, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '700' as const },
  heading: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '500' as const, letterSpacing: 0.4 },
  /** números de mm de chuva: tabular para alinhar colunas */
  metric: { fontSize: 28, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
};

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

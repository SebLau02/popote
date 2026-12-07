import { useColorScheme, type TextStyle } from 'react-native';

import type { AisleKey } from '../domain/types.ts';

// Valeurs du design system « Popote » (tokens.json de la maquette).
const light = {
  bg: '#fbf6ee',
  surface: '#ffffff',
  surfaceSunken: '#f3ebdf',
  line: '#e6daca',
  ink: '#2a1f1a',
  inkMuted: '#6e6058',
  inkDisabled: '#a89a8e',
  paprika: '#c8452b',
  onPaprika: '#ffffff',
  paprikaSoft: '#fbe3db',
  paprikaInk: '#a3361f',
  saffron: '#e9a23b',
  onSaffron: '#2a1f1a',
  saffronSoft: '#fcefd8',
  herb: '#2a7047',
  onHerb: '#ffffff',
  herbSoft: '#e1f2e6',
  danger: '#b42318',
  focus: '#2662a8',
  produce: '#2a7047',
  produceSoft: '#e1f2e6',
  fresh: '#2662a8',
  freshSoft: '#dfeaf7',
  pantry: '#9a5b0c',
  pantrySoft: '#f7ead3',
  frozen: '#0b6e77',
  frozenSoft: '#dcf2f3',
  other: '#6b6158',
  otherSoft: '#eee8e1',
  shadowCard: '0px 1px 2px rgba(42,31,26,0.06), 0px 6px 16px rgba(42,31,26,0.06)',
  shadowFloat: '0px 8px 28px rgba(42,31,26,0.16)',
};

export type Palette = typeof light;

const dark: Palette = {
  bg: '#17130f',
  surface: '#221c17',
  surfaceSunken: '#1c1713',
  line: '#3a3028',
  ink: '#f5ede2',
  inkMuted: '#b5a79a',
  inkDisabled: '#6b5f55',
  paprika: '#e8674b',
  onPaprika: '#1a0f0b',
  paprikaSoft: '#3a211a',
  paprikaInk: '#f09a83',
  saffron: '#f0b456',
  onSaffron: '#2a1f1a',
  saffronSoft: '#36290f',
  herb: '#6cc58f',
  onHerb: '#0f2418',
  herbSoft: '#1b3024',
  danger: '#f97066',
  focus: '#7fb0ee',
  produce: '#6cc58f',
  produceSoft: '#1b3024',
  fresh: '#7fb0ee',
  freshSoft: '#17263a',
  pantry: '#e8b266',
  pantrySoft: '#33250f',
  frozen: '#5cc9d2',
  frozenSoft: '#10302f',
  other: '#b8ada2',
  otherSoft: '#2a241f',
  shadowCard: '0px 1px 2px rgba(0,0,0,0.5)',
  shadowFloat: '0px 8px 28px rgba(0,0,0,0.6)',
};

export const useColors = (): Palette => (useColorScheme() === 'dark' ? dark : light);

export const aisleColors = (c: Palette, aisle: AisleKey) => ({
  color: c[aisle],
  background: c[`${aisle}Soft`],
});

export const space = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s8: 32, s12: 48 } as const;

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;

export const fonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  display: 'Fraunces_600SemiBold',
} as const;

export const typography = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  titleLg: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32 },
  titleMd: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  headline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodySm: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18 },
  caption: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  quantity: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, TextStyle>;

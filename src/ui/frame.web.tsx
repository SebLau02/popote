import { usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useApp } from '../state/AppProvider.tsx';
import { Txt } from './primitives.tsx';
import { fonts, radius, space, useColors } from './theme.ts';

/** En-tête de la démo web, au-dessus de toutes les pages. */
export function Frame({ children }: { children: ReactNode }) {
  const { data } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const c = useColors();
  const planned = data.mealPlan.length;
  const links = [
    { href: '/', label: 'Recettes' },
    { href: '/courses', label: `Planning & courses${planned ? ` · ${planned}` : ''}` },
  ] as const;

  return (
    <View style={[styles.fill, { backgroundColor: c.bg }]}>
      <View style={[styles.header, { backgroundColor: c.surface, borderBottomColor: c.line }]}>
        <View style={styles.bar}>
          <Text style={[styles.brand, { color: c.paprika }]}>Popote</Text>
          <View style={styles.nav}>
            {links.map(({ href, label }) => {
              const active = pathname === href;
              return (
                <Pressable
                  key={href}
                  accessibilityRole="link"
                  onPress={() => router.navigate(href)}
                  style={[styles.link, active && { backgroundColor: c.paprikaSoft }]}>
                  <Txt v="label" color={active ? 'paprikaInk' : 'inkMuted'}>
                    {label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          <Txt v="bodySm" color="inkMuted" style={styles.about}>
            Projet portfolio · React Native + Expo (Web)
          </Txt>
        </View>
      </View>
      {/* La fiche recette n'a pas de mise en page large : elle reste en colonne. */}
      <View style={[styles.fill, pathname.startsWith('/recette/') && styles.column]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  header: { borderBottomWidth: 1 },
  bar: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: space.s6,
    rowGap: space.s2,
    paddingVertical: space.s3,
    paddingHorizontal: space.s6,
  },
  brand: { fontFamily: fonts.display, fontSize: 26 },
  nav: { flexDirection: 'row', gap: space.s2 },
  link: { paddingVertical: 10, paddingHorizontal: space.s4, borderRadius: radius.pill },
  about: { marginLeft: 'auto' },
});

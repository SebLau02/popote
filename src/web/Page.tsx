import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { demoStore } from '../data/demoStore.ts';
import { NO_FILTERS } from '../domain/filter.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Button, Txt } from '../ui/primitives.tsx';
import { radius, space, useColors } from '../ui/theme.ts';

/** Page large de la démo : bandeau puis colonnes qui passent l'une sous l'autre. */
export function Page({ children }: { children: ReactNode }) {
  const { refresh, setFilters } = useApp();
  const c = useColors();
  // Repart d'un formulaire vierge après une réinitialisation.
  const [version, setVersion] = useState(0);

  const reset = async () => {
    demoStore.reset();
    setFilters(NO_FILTERS);
    await refresh();
    setVersion((value) => value + 1);
  };

  return (
    <ScrollView>
      <View style={styles.page}>
        <View style={[styles.banner, { backgroundColor: c.saffronSoft }]}>
          <View style={[styles.dot, { backgroundColor: c.saffron }]} />
          <Txt v="bodySm" style={styles.fill}>
            <Txt v="label">Mode démo</Txt> — données fictives, rien n’est enregistré.
          </Txt>
          <Button
            small
            variant="secondary"
            icon="refresh"
            label="Réinitialiser"
            onPress={() => void reset()}
          />
        </View>
        <View key={version} style={styles.columns}>
          {children}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { width: '100%', maxWidth: 1200, alignSelf: 'center', padding: space.s6, gap: space.s6 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    paddingVertical: space.s3,
    paddingHorizontal: space.s4,
    borderRadius: radius.lg,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: space.s8 },
});

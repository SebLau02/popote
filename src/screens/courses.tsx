import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { plural } from '../domain/quantities.ts';
import { useApp } from '../state/AppProvider.tsx';
import { useShoppingList } from '../state/useShoppingList.ts';
import { AisleList } from '../ui/AisleList.tsx';
import { Screen } from '../ui/layout.tsx';
import { Button, Txt } from '../ui/primitives.tsx';
import { radius, space, useColors } from '../ui/theme.ts';

export default function Courses() {
  const { data } = useApp();
  const router = useRouter();
  const c = useColors();
  const { groups, total, done } = useShoppingList();

  return (
    <Screen>
      <View style={styles.row}>
        <Txt v="display">Courses</Txt>
        <Button
          small
          variant="secondary"
          icon="plus"
          label="Article"
          onPress={() => router.push('/article')}
        />
      </View>

      {total === 0 ? (
        <Txt color="inkMuted">
          La liste est vide. Ajoute des recettes au planning ou un article.
        </Txt>
      ) : (
        <View style={styles.progress}>
          <View style={styles.row}>
            <Txt v="bodySm" color="inkMuted">
              <Txt v="label">
                {done} sur {total}
              </Txt>{' '}
              articles dans le panier
            </Txt>
            <Txt v="bodySm" color="inkMuted">
              {plural(data.mealPlan.length, 'recette')}
            </Txt>
          </View>
          <View style={[styles.track, { backgroundColor: c.surfaceSunken }]}>
            <View
              style={[styles.bar, { width: `${(done / total) * 100}%`, backgroundColor: c.herb }]}
            />
          </View>
        </View>
      )}

      {groups.map((group) => (
        <AisleList key={group.aisle} group={group} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s3,
  },
  progress: { gap: 6 },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: radius.pill },
});

import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatQuantity, plural } from '../../domain/quantities.ts';
import { aggregatePlan, groupByAisle } from '../../domain/shopping.ts';
import { useApp } from '../../state/AppProvider.tsx';
import { Screen } from '../../ui/layout.tsx';
import { Button, Txt } from '../../ui/primitives.tsx';
import { AisleHeader, ShoppingItem } from '../../ui/shopping.tsx';
import { radius, space, useColors } from '../../ui/theme.ts';

export default function Courses() {
  const { data, run } = useApp();
  const router = useRouter();
  const c = useColors();

  const sources = new Map(
    aggregatePlan(data.mealPlan, data.recipes, data.ingredients).map((item) => [
      item.id,
      item.sources,
    ]),
  );
  const names = new Map(data.ingredients.map((item) => [item.id, item.name]));
  const groups = groupByAisle(
    data.shopping.map((entry) => ({
      ...entry,
      name: entry.customName ?? names.get(entry.ingredientId ?? '') ?? '',
    })),
  );
  const total = data.shopping.length;
  const done = data.shopping.filter((entry) => entry.isChecked).length;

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
        <View key={group.aisle} style={styles.group}>
          <AisleHeader aisle={group.aisle} count={group.items.length} />
          <View style={[styles.list, { borderColor: c.line }]}>
            {group.items.map((item) => {
              const from = sources.get(item.id) ?? [];
              const custom = item.ingredientId === null;
              return (
                <ShoppingItem
                  key={item.id}
                  name={item.name}
                  quantity={formatQuantity(item.totalQuantity, item.unit)}
                  source={from.length > 1 ? `${from.length} recettes` : (from[0] ?? '')}
                  custom={custom}
                  checked={item.isChecked}
                  onToggle={() =>
                    void run((store) => store.setChecked(item.id, !item.isChecked))
                  }
                  onRemove={
                    custom ? () => void run((store) => store.removeManualItem(item.id)) : undefined
                  }
                />
              );
            })}
          </View>
        </View>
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
  group: { gap: space.s2 },
  list: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
});

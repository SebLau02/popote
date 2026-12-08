import { StyleSheet, View } from 'react-native';

import { formatRecipeQuantity } from '../domain/quantities.ts';
import type { Recipe } from '../domain/types.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Txt } from './primitives.tsx';
import { radius, space, useColors } from './theme.ts';

/** Ingrédients, avec les quantités pour le nombre de portions choisi. */
export function IngredientList({ recipe, servings }: { recipe: Recipe; servings: number }) {
  const { data } = useApp();
  const c = useColors();
  const names = new Map(data.ingredients.map((item) => [item.id, item.name]));
  return (
    <View style={styles.group}>
      <Txt v="titleMd">Ingrédients</Txt>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }]}>
        {recipe.ingredients.map((line, index) => (
          <View
            key={index}
            style={[
              styles.line,
              index > 0 && { borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth },
            ]}>
            <Txt style={styles.fill}>{names.get(line.ingredientId)}</Txt>
            <Txt v="quantity">
              {formatRecipeQuantity(line.quantity, line.unit, recipe.defaultServings, servings)}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

export function Steps({ instructions }: { instructions: string[] }) {
  const c = useColors();
  if (instructions.length === 0) return null;
  return (
    <View style={styles.steps}>
      <Txt v="titleMd">Préparation</Txt>
      {instructions.map((step, index) => (
        <View key={index} style={styles.step}>
          <View style={[styles.number, { backgroundColor: c.paprikaSoft }]}>
            <Txt v="label" color="paprikaInk">
              {index + 1}
            </Txt>
          </View>
          <Txt style={styles.fill}>{step}</Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  group: { gap: space.s2 },
  card: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  line: { flexDirection: 'row', gap: space.s3, paddingVertical: 10, paddingHorizontal: space.s4 },
  steps: { gap: space.s3 },
  step: { flexDirection: 'row', gap: space.s3 },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

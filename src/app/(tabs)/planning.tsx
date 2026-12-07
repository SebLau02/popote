import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDuration, plural } from '../../domain/quantities.ts';
import { useApp } from '../../state/AppProvider.tsx';
import { Screen } from '../../ui/layout.tsx';
import { Button, Txt } from '../../ui/primitives.tsx';
import { RecipeImage, ServingsStepper } from '../../ui/recipe.tsx';
import { radius, space, useColors } from '../../ui/theme.ts';

export default function Planning() {
  const { data, run } = useApp();
  const router = useRouter();
  const c = useColors();

  const entries = data.mealPlan.flatMap((entry) => {
    const recipe = data.recipes.find((item) => item.id === entry.recipeId);
    return recipe ? [{ entry, recipe }] : [];
  });
  const servings = entries.reduce((total, { entry }) => total + entry.servings, 0);
  const aisles = new Set(data.shopping.map((item) => item.category)).size;
  const card = { backgroundColor: c.surface, borderColor: c.line };

  return (
    <Screen>
      <View>
        <Txt v="display">Planning</Txt>
        <Txt v="bodySm" color="inkMuted">
          {entries.length === 0
            ? 'Aucune recette prévue pour le moment.'
            : `${plural(entries.length, 'recette')} · ${plural(servings, 'portion')} au total`}
        </Txt>
      </View>

      {entries.map(({ entry, recipe }) => (
        <View key={entry.id} style={[styles.entry, card, { boxShadow: c.shadowCard }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Voir ${recipe.title}`}
            onPress={() => router.push(`/recette/${recipe.id}`)}>
            <RecipeImage recipe={recipe} letterSize={30} style={styles.thumb} />
          </Pressable>
          <View style={styles.details}>
            <View style={styles.row}>
              <Txt v="headline" style={styles.flex}>
                {recipe.title}
              </Txt>
              <Button
                small
                variant="ghost"
                icon="x"
                accessibilityLabel="Retirer du planning"
                onPress={() => void run((store) => store.unplanRecipe(recipe.id))}
              />
            </View>
            <View style={styles.row}>
              <Txt v="bodySm" color="inkMuted">
                {formatDuration(recipe.durationMinutes)}
              </Txt>
              <ServingsStepper
                value={entry.servings}
                onChange={(value) => void run((store) => store.planRecipe(recipe.id, value))}
              />
            </View>
          </View>
        </View>
      ))}

      <Button
        dashed
        variant="secondary"
        icon="plus"
        label="Ajouter une recette"
        onPress={() => router.navigate('/')}
      />

      <View style={[styles.summary, card]}>
        <View style={styles.row}>
          <Txt v="headline">Liste de courses</Txt>
          <Txt v="bodySm" color="inkMuted">
            {plural(data.shopping.length, 'article')} · {plural(aisles, 'rayon')}
          </Txt>
        </View>
        <Button
          label="Générer la liste de courses"
          disabled={data.shopping.length === 0}
          onPress={() => router.navigate('/courses')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  entry: {
    flexDirection: 'row',
    gap: space.s3,
    padding: space.s3,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  thumb: { width: 72, height: 72, borderRadius: radius.sm },
  details: { flex: 1, minWidth: 0, gap: space.s2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s2,
  },
  summary: { padding: space.s4, borderWidth: 1, borderRadius: radius.lg, gap: space.s3 },
});

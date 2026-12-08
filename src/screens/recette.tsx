import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDuration, plural } from '../domain/quantities.ts';
import { useApp } from '../state/AppProvider.tsx';
import { BottomBar } from '../ui/layout.tsx';
import { Button, Txt } from '../ui/primitives.tsx';
import { RecipeActions } from '../ui/RecipeActions';
import { IngredientList, Steps } from '../ui/RecipeContent.tsx';
import { RecipeImage, ServingsStepper, TagList } from '../ui/recipe.tsx';
import { radius, space, useColors } from '../ui/theme.ts';

export default function FicheRecette() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, deviceId, run } = useApp();
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();

  const recipe = data.recipes.find((item) => item.id === id);
  const planned = data.mealPlan.find((entry) => entry.recipeId === id);
  const [chosen, setServings] = useState<number | null>(null);

  if (!recipe) return <Redirect href="/" />;

  const servings = chosen ?? planned?.servings ?? recipe.defaultServings;
  const owned = recipe.ownerDeviceId === deviceId;
  const portions = plural(servings, 'portion');
  const upToDate = planned?.servings === servings;

  return (
    <View style={[styles.fill, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View>
          <RecipeImage recipe={recipe} letterSize={120} style={styles.hero} />
          <Button
            variant="secondary"
            icon="back"
            accessibilityLabel="Retour au catalogue"
            onPress={() => router.back()}
            style={[styles.back, { top: insets.top + space.s2 }]}
          />
        </View>
        <View style={[styles.body, { backgroundColor: c.bg }]}>
          <View style={styles.group}>
            <Txt v="titleLg">{recipe.title}</Txt>
            <View style={styles.meta}>
              {recipe.durationMinutes !== null && (
                <Txt v="bodySm" color="inkMuted">
                  {formatDuration(recipe.durationMinutes)}
                </Txt>
              )}
              <Txt v="bodySm" color="inkMuted">
                {owned
                  ? 'Créée sur cet appareil'
                  : plural(recipe.ingredients.length, 'ingrédient')}
              </Txt>
            </View>
            <TagList tags={recipe.tags} />
          </View>

          <RecipeActions recipe={recipe} />

          <View style={[styles.card, styles.servings, cardColors(c)]}>
            <View>
              <Txt v="label">Portions</Txt>
              <Txt v="bodySm" color="inkMuted">
                Recette prévue pour {recipe.defaultServings}
              </Txt>
            </View>
            <ServingsStepper value={servings} onChange={setServings} />
          </View>

          <IngredientList recipe={recipe} servings={servings} />
          <Steps instructions={recipe.instructions} />
        </View>
      </ScrollView>
      <BottomBar>
        <Button
          icon={upToDate ? 'check' : 'plus'}
          disabled={upToDate}
          label={
            upToDate
              ? `Dans le planning · ${portions}`
              : planned
                ? `Mettre à jour · ${portions}`
                : `Ajouter au planning · ${portions}`
          }
          onPress={() => void run((store) => store.planRecipe(recipe.id, servings))}
        />
      </BottomBar>
    </View>
  );
}

const cardColors = (c: ReturnType<typeof useColors>) => ({
  backgroundColor: c.surface,
  borderColor: c.line,
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingBottom: space.s6 },
  hero: { height: 280 },
  back: { position: 'absolute', left: space.s4 },
  body: {
    marginTop: -24,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: space.s6,
    paddingHorizontal: space.s4,
    gap: space.s5,
  },
  group: { gap: space.s2 },
  meta: { flexDirection: 'row', gap: space.s4 },
  card: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  servings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.s3,
    paddingHorizontal: space.s4,
  },
});

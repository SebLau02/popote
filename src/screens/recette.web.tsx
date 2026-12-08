import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDuration, plural } from '../domain/quantities.ts';
import type { Recipe } from '../domain/types.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Button, LinkText, Txt } from '../ui/primitives.tsx';
import { IngredientList, Steps } from '../ui/RecipeContent.tsx';
import { RecipeImage, ServingsStepper, TagList } from '../ui/recipe.tsx';
import { radius, space, useColors } from '../ui/theme.ts';
import { Grid } from '../web/Grid.tsx';
import { Page } from '../web/Page.tsx';

export default function FicheRecette() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useApp();
  const recipe = data.recipes.find((item) => item.id === id);
  if (!recipe) return <Redirect href="/" />;
  return (
    <Page>
      <Fiche key={recipe.id} recipe={recipe} />
    </Page>
  );
}

function Fiche({ recipe }: { recipe: Recipe }) {
  const { data, run } = useApp();
  const router = useRouter();
  const c = useColors();
  const planned = data.mealPlan.find((entry) => entry.recipeId === recipe.id);
  const [chosen, setServings] = useState<number | null>(null);

  const servings = chosen ?? planned?.servings ?? recipe.defaultServings;
  const portions = plural(servings, 'portion');
  const upToDate = planned?.servings === servings;
  const meta = [
    formatDuration(recipe.durationMinutes),
    plural(recipe.ingredients.length, 'ingrédient'),
  ].filter(Boolean);

  return (
    <>
      <View style={styles.heading}>
        <LinkText
          label="‹ Retour aux recettes"
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
        />
        <Txt v="display">{recipe.title}</Txt>
        <Txt v="bodySm" color="inkMuted">
          {meta.join(' · ')}
        </Txt>
        <TagList tags={recipe.tags} />
      </View>

      <View style={styles.aside}>
        <RecipeImage recipe={recipe} letterSize={120} style={styles.image} />
        <View style={[styles.servings, { backgroundColor: c.surface, borderColor: c.line }]}>
          <View>
            <Txt v="label">Portions</Txt>
            <Txt v="bodySm" color="inkMuted">
              Recette prévue pour {recipe.defaultServings}
            </Txt>
          </View>
          <ServingsStepper value={servings} onChange={setServings} />
        </View>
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
      </View>

      <View style={styles.content}>
        <Grid minWidth={300}>
          <IngredientList recipe={recipe} servings={servings} />
          <Steps instructions={recipe.instructions} />
        </Grid>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { width: '100%', gap: space.s2 },
  aside: { flexGrow: 1, flexShrink: 1, flexBasis: 360, maxWidth: 420, gap: space.s4 },
  content: { flexGrow: 999, flexShrink: 1, flexBasis: 520, minWidth: 0 },
  image: { aspectRatio: 4 / 3, borderRadius: radius.lg },
  servings: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s3,
    paddingVertical: space.s3,
    paddingHorizontal: space.s4,
    borderWidth: 1,
    borderRadius: radius.md,
  },
});

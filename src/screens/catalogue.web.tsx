import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  criterionLabel,
  filterRecipes,
  ingredientUsage,
  toggle,
  type IngredientMode,
} from '../domain/filter.ts';
import { plural } from '../domain/quantities.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Button, Chip, LinkText, SearchField, SegmentedControl, Txt } from '../ui/primitives.tsx';
import { RecipeCard } from '../ui/recipe.tsx';
import { space } from '../ui/theme.ts';
import { Grid } from '../web/Grid.tsx';
import { Page } from '../web/Page.tsx';

const MODES: { value: IngredientMode; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'any', label: 'Au moins un' },
];

const SHOWN = 7;

export default function Catalogue() {
  const { data, filters, setFilters, run } = useApp();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);

  const recipes = filterRecipes(data.recipes, filters);
  const planned = new Set(data.mealPlan.map((entry) => entry.recipeId));
  const usage = ingredientUsage(data.recipes, data.ingredients);
  const chips = usage.filter(
    ({ ingredient }, index) =>
      expanded || index < SHOWN || filters.ingredientIds.includes(ingredient.id),
  );
  const tags = [...new Set(data.recipes.flatMap((recipe) => recipe.tags))];

  return (
    <Page>
      <View style={styles.aside}>
        <Txt v="display">{"Qu'est-ce qu'on mange ?"}</Txt>
        <SearchField
          value={filters.query}
          onChangeText={(query) => setFilters({ ...filters, query })}
          placeholder="Rechercher une recette, un tag…"
        />
        <View style={styles.block}>
          <Txt v="label">Ingrédients</Txt>
          <SegmentedControl
            options={MODES}
            value={filters.mode}
            onChange={(mode) => setFilters({ ...filters, mode })}
          />
          <View style={styles.chips}>
            {chips.map(({ ingredient, count }) => (
              <Chip
                key={ingredient.id}
                label={ingredient.name}
                count={count}
                selected={filters.ingredientIds.includes(ingredient.id)}
                onPress={() =>
                  setFilters({
                    ...filters,
                    ingredientIds: toggle(filters.ingredientIds, ingredient.id),
                  })
                }
              />
            ))}
          </View>
          {usage.length > SHOWN && (
            <LinkText
              label={expanded ? 'Voir moins' : 'Voir tous les ingrédients'}
              onPress={() => setExpanded(!expanded)}
            />
          )}
        </View>
        <View style={styles.block}>
          <Txt v="label">Tags</Txt>
          <View style={styles.chips}>
            {tags.map((tag) => (
              <Chip
                key={tag}
                label={tag}
                selected={filters.tags.includes(tag)}
                onPress={() => setFilters({ ...filters, tags: toggle(filters.tags, tag) })}
              />
            ))}
          </View>
        </View>
        <Button
          variant="accent"
          icon="dice"
          label="Recette au hasard"
          disabled={recipes.length === 0}
          onPress={() => router.push('/hasard')}
        />
      </View>

      <View style={styles.results}>
        <Txt v="bodySm" color="inkMuted">
          <Txt v="label">{plural(recipes.length, 'recette')}</Txt>
          {criterionLabel(filters)}
        </Txt>
        {recipes.length === 0 && (
          <Txt color="inkMuted">Aucune recette ne correspond à ta recherche.</Txt>
        )}
        <Grid minWidth={210}>
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              added={planned.has(recipe.id)}
              onPress={() => router.push(`/recette/${recipe.id}`)}
              onTogglePlan={() =>
                void run((store) =>
                  planned.has(recipe.id)
                    ? store.unplanRecipe(recipe.id)
                    : store.planRecipe(recipe.id, recipe.defaultServings),
                )
              }
            />
          ))}
        </Grid>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  aside: { flexGrow: 1, flexShrink: 1, flexBasis: 280, maxWidth: 320, gap: space.s5 },
  results: { flexGrow: 999, flexShrink: 1, flexBasis: 560, minWidth: 0, gap: space.s4 },
  block: { gap: space.s3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
});

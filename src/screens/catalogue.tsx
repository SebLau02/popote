import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  criterionLabel,
  filterRecipes,
  ingredientUsage,
  toggle,
  type IngredientMode,
} from '../domain/filter.ts';
import { plural } from '../domain/quantities.ts';
import { api } from '../services/config';
import { errorMessage, useApp } from '../state/AppProvider.tsx';
import { NewRecipeButton } from '../ui/NewRecipeButton';
import { Button, Chip, LinkText, SearchField, SegmentedControl, Txt } from '../ui/primitives.tsx';
import { RecipeCard } from '../ui/recipe.tsx';
import { space, useColors } from '../ui/theme.ts';

const MODES: { value: IngredientMode; label: string }[] = [
  { value: 'all', label: 'Tous les ingrédients' },
  { value: 'any', label: 'Au moins un' },
];

export default function Catalogue() {
  const { data, filters, setFilters, run, sync } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const cardWidth = (useWindowDimensions().width - 2 * space.s4 - space.s3) / 2;

  const recipes = filterRecipes(data.recipes, filters);
  const planned = new Set(data.mealPlan.map((entry) => entry.recipeId));

  const chips = ingredientUsage(data.recipes, data.ingredients).map((item) => item.ingredient);
  const toggleIngredient = (id: string) =>
    setFilters({ ...filters, ingredientIds: toggle(filters.ingredientIds, id) });
  const criterion = criterionLabel(filters);

  const pull = async () => {
    setRefreshing(true);
    try {
      await sync();
    } catch (error) {
      Alert.alert('Actualisation impossible', errorMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Txt v="display" style={styles.flex}>
          {"Qu'est-ce qu'on mange ?"}
        </Txt>
        <NewRecipeButton />
      </View>
      <SearchField
        value={filters.query}
        onChangeText={(query) => setFilters({ ...filters, query })}
        placeholder="Rechercher une recette, un tag…"
      />
      {chips.length > 0 && (
        <View style={styles.filters}>
          <View style={styles.row}>
            <Txt v="label">Filtrer par ingrédients</Txt>
            {filters.ingredientIds.length > 0 && (
              <LinkText
                label="Effacer"
                onPress={() => setFilters({ ...filters, ingredientIds: [] })}
              />
            )}
          </View>
          <SegmentedControl
            options={MODES}
            value={filters.mode}
            onChange={(mode) => setFilters({ ...filters, mode })}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.bleed}
            contentContainerStyle={styles.chips}>
            {chips.map((ingredient) => (
              <Chip
                key={ingredient.id}
                label={ingredient.name}
                selected={filters.ingredientIds.includes(ingredient.id)}
                onPress={() => toggleIngredient(ingredient.id)}
              />
            ))}
          </ScrollView>
        </View>
      )}
      {data.recipes.length > 0 && (
        <View style={styles.row}>
          <Txt v="bodySm" color="inkMuted" style={styles.flex}>
            <Txt v="label">{plural(recipes.length, 'recette')}</Txt>
            {criterion}
          </Txt>
          <Button
            small
            variant="accent"
            icon="dice"
            label="Au hasard"
            disabled={recipes.length === 0}
            onPress={() => router.push('/hasard')}
          />
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.s3 }]}
      columnWrapperStyle={styles.columns}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        api ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void pull()}
            progressViewOffset={insets.top}
            colors={[c.paprika]}
            tintColor={c.paprika}
          />
        ) : undefined
      }
      numColumns={2}
      data={recipes}
      keyExtractor={(recipe) => recipe.id}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Txt color="inkMuted" style={styles.empty}>
          {data.recipes.length === 0
            ? 'Aucune recette pour le moment. Crée la première avec le bouton +.'
            : 'Aucune recette ne correspond à ta recherche.'}
        </Txt>
      }
      renderItem={({ item }) => (
        <View style={{ width: cardWidth }}>
          <RecipeCard
            recipe={item}
            added={planned.has(item.id)}
            onPress={() => router.push(`/recette/${item.id}`)}
            onTogglePlan={() =>
              void run((store) =>
                planned.has(item.id)
                  ? store.unplanRecipe(item.id)
                  : store.planRecipe(item.id, item.defaultServings),
              )
            }
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.s4, paddingBottom: space.s6, gap: space.s3 },
  columns: { gap: space.s3 },
  header: { gap: space.s4, marginBottom: space.s1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s3 },
  flex: { flex: 1 },
  filters: { gap: space.s2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s3,
  },
  bleed: { marginHorizontal: -space.s4 },
  chips: { gap: space.s2, paddingHorizontal: space.s4 },
  empty: { textAlign: 'center', paddingVertical: space.s8 },
});

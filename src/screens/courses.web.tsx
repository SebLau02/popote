import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDuration, plural } from '../domain/quantities.ts';
import { parseQuantity } from '../domain/text.ts';
import { AISLES, type AisleKey } from '../domain/types.ts';
import { useApp } from '../state/AppProvider.tsx';
import { useShoppingList } from '../state/useShoppingList.ts';
import { AisleList } from '../ui/AisleList.tsx';
import { Button, Input, Txt } from '../ui/primitives.tsx';
import { ServingsStepper } from '../ui/recipe.tsx';
import { fonts, radius, space, useColors } from '../ui/theme.ts';
import { Grid } from '../web/Grid.tsx';
import { Page } from '../web/Page.tsx';

export default function PlanningEtCourses() {
  return (
    <Page>
      <Planning />
      <Courses />
    </Page>
  );
}

function Planning() {
  const { data, run } = useApp();
  const router = useRouter();
  const c = useColors();
  const entries = data.mealPlan.flatMap((entry) => {
    const recipe = data.recipes.find((item) => item.id === entry.recipeId);
    return recipe ? [{ entry, recipe }] : [];
  });
  const servings = entries.reduce((total, { entry }) => total + entry.servings, 0);

  return (
    <View style={styles.planning}>
      <Txt v="titleLg">Planning</Txt>
      <Txt v="bodySm" color="inkMuted">
        {entries.length === 0
          ? 'Aucune recette prévue pour le moment.'
          : `${plural(entries.length, 'recette')} · ${plural(servings, 'portion')}`}
      </Txt>
      {entries.map(({ entry, recipe }) => (
        <View
          key={entry.id}
          style={[
            styles.card,
            { backgroundColor: c.surface, borderColor: c.line, boxShadow: c.shadowCard },
          ]}>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push(`/recette/${recipe.id}`)}
              style={styles.fill}>
              <Txt v="headline">{recipe.title}</Txt>
            </Pressable>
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
      ))}
    </View>
  );
}

function Courses() {
  const { groups, total, done } = useShoppingList();
  return (
    <View style={styles.courses}>
      <View style={[styles.row, styles.wrap]}>
        <Txt v="titleLg">Liste de courses</Txt>
        <Txt v="bodySm" color="inkMuted">
          <Txt v="label">
            {done} sur {total}
          </Txt>{' '}
          dans le panier
        </Txt>
      </View>
      <AddItem />
      {total === 0 && (
        <Txt color="inkMuted">La liste est vide. Ajoute des recettes ou un article.</Txt>
      )}
      <Grid minWidth={300}>
        {groups.map((group) => (
          <AisleList key={group.aisle} group={group} />
        ))}
      </Grid>
    </View>
  );
}

function AddItem() {
  const { run } = useApp();
  const c = useColors();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState<AisleKey>('other');

  const add = () => {
    if (!name.trim()) return;
    void run((store) =>
      store.addManualItem({ name, quantity: parseQuantity(quantity), unit: '', category }),
    );
    setName('');
    setQuantity('');
  };

  return (
    <View style={[styles.form, { backgroundColor: c.surface, borderColor: c.line }]}>
      <Input
        accessibilityLabel="Article"
        placeholder="Ajouter un article (ex. éponges)"
        value={name}
        onChangeText={setName}
        onSubmitEditing={add}
        style={styles.name}
      />
      <Input
        accessibilityLabel="Quantité"
        placeholder="Qté"
        value={quantity}
        onChangeText={setQuantity}
        onSubmitEditing={add}
        style={styles.quantity}
      />
      <select
        aria-label="Rayon"
        value={category}
        onChange={(event) => setCategory(event.target.value as AisleKey)}
        style={{
          flex: '1 1 130px',
          height: 40,
          padding: '0 12px',
          border: 0,
          borderRadius: radius.sm,
          fontFamily: fonts.regular,
          fontSize: 15,
          color: c.ink,
          backgroundColor: c.surfaceSunken,
        }}>
        {AISLES.map((aisle) => (
          <option key={aisle.key} value={aisle.key}>
            {aisle.label}
          </option>
        ))}
      </select>
      <Button small icon="plus" label="Ajouter" disabled={!name.trim()} onPress={add} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  planning: { flexGrow: 1, flexShrink: 1, flexBasis: 340, maxWidth: 420, gap: space.s3 },
  courses: { flexGrow: 999, flexShrink: 1, flexBasis: 520, minWidth: 0, gap: space.s4 },
  card: { padding: space.s4, gap: space.s3, borderWidth: 1, borderRadius: radius.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s2,
  },
  wrap: { flexWrap: 'wrap' },
  form: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.s2,
    padding: space.s3,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  name: { flexGrow: 3, flexBasis: 180, minHeight: 40, paddingVertical: space.s2 },
  quantity: { flexGrow: 1, flexBasis: 80, width: 80, minHeight: 40, paddingVertical: space.s2 },
});

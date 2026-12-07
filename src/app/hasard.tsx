import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { filterRecipes, pickRandom } from '../domain/filter.ts';
import { formatDuration, plural } from '../domain/quantities.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Sheet } from '../ui/layout.tsx';
import { Badge, Button, Txt } from '../ui/primitives.tsx';
import { RecipeImage, ServingsStepper, TagList } from '../ui/recipe.tsx';
import { radius, space, useColors } from '../ui/theme.ts';

export default function Hasard() {
  const { data, filters, run } = useApp();
  const router = useRouter();
  const c = useColors();
  const pool = filterRecipes(data.recipes, filters);
  const filtered = pool.length < data.recipes.length;

  const [pickedId, setPicked] = useState(() => pickRandom(pool)?.id);
  const [chosen, setServings] = useState<number | null>(null);
  const recipe = data.recipes.find((item) => item.id === pickedId);
  const close = () => router.back();

  if (!recipe) {
    return (
      <Sheet onClose={close}>
        <Txt>Aucune recette à tirer au sort.</Txt>
        <Button variant="secondary" label="Fermer" onPress={close} />
      </Sheet>
    );
  }

  const servings = chosen ?? recipe.defaultServings;
  const meta = [
    formatDuration(recipe.durationMinutes),
    `${plural(recipe.defaultServings, 'portion')} par défaut`,
    plural(recipe.ingredients.length, 'ingrédient'),
  ].filter(Boolean);

  return (
    <Sheet onClose={close}>
      <View style={styles.row}>
        <View style={styles.origin}>
          <Badge tone="saffron" icon="dice">
            Tirage au sort
          </Badge>
          <Txt v="bodySm" color="inkMuted">
            parmi {plural(pool.length, 'recette')}
            {filtered ? (pool.length > 1 ? ' filtrées' : ' filtrée') : ''}
          </Txt>
        </View>
        <Button small variant="secondary" icon="x" accessibilityLabel="Fermer" onPress={close} />
      </View>
      <RecipeImage recipe={recipe} letterSize={96} style={styles.image} />
      <View style={styles.group}>
        <Txt v="titleLg">{recipe.title}</Txt>
        <Txt v="bodySm" color="inkMuted">
          {meta.join(' · ')}
        </Txt>
        <TagList tags={recipe.tags} />
      </View>
      <View style={[styles.row, styles.card, { backgroundColor: c.surface, borderColor: c.line }]}>
        <Txt v="label">Pour combien ?</Txt>
        <ServingsStepper value={servings} onChange={setServings} />
      </View>
      <View style={styles.group}>
        <Button
          icon="plus"
          label="Ajouter au planning"
          onPress={() => {
            void run((store) => store.planRecipe(recipe.id, servings));
            close();
          }}
        />
        <View style={styles.actions}>
          <Button
            variant="secondary"
            label="Voir la fiche"
            onPress={() => router.replace(`/recette/${recipe.id}`)}
            style={styles.flex}
          />
          <Button
            variant="accent"
            icon="dice"
            label="Relancer"
            disabled={pool.length < 2}
            onPress={() => {
              setPicked(pickRandom(pool, recipe.id)?.id);
              setServings(null);
            }}
            style={styles.flex}
          />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s2,
  },
  origin: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.s2 },
  image: { height: 210, borderRadius: radius.lg },
  group: { gap: space.s2 },
  card: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: space.s3,
    paddingHorizontal: space.s4,
  },
  actions: { flexDirection: 'row', gap: space.s2 },
});

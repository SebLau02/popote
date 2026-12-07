import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDuration, formatRecipeQuantity, plural } from '../../domain/quantities.ts';
import { deleteRecipeImage } from '../../services/images.ts';
import { useApp } from '../../state/AppProvider.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { BottomBar } from '../../ui/layout.tsx';
import { Button, Txt } from '../../ui/primitives.tsx';
import { RecipeImage, ServingsStepper, TagList } from '../../ui/recipe.tsx';
import { radius, space, useColors } from '../../ui/theme.ts';

export default function FicheRecette() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, deviceId, run, syncSoon } = useApp();
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();

  const recipe = data.recipes.find((item) => item.id === id);
  const planned = data.mealPlan.find((entry) => entry.recipeId === id);
  const [chosen, setServings] = useState<number | null>(null);

  if (!recipe) return <Redirect href="/" />;

  const servings = chosen ?? planned?.servings ?? recipe.defaultServings;
  const owned = recipe.ownerDeviceId === deviceId;
  const names = new Map(data.ingredients.map((item) => [item.id, item.name]));
  const portions = plural(servings, 'portion');
  const upToDate = planned?.servings === servings;

  const remove = () =>
    Alert.alert('Supprimer la recette ?', recipe.title, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          router.back();
          void run(async (store) => {
            const image = await store.deleteRecipe(recipe.id, deviceId);
            if (image) deleteRecipeImage(image);
            syncSoon();
          });
        },
      },
    ]);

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

          {owned ? (
            <View style={styles.actions}>
              <Button
                small
                variant="secondary"
                label="Modifier"
                onPress={() => router.push({ pathname: '/edition', params: { id: recipe.id } })}
                style={styles.fill}
              />
              <Button
                small
                variant="danger"
                icon="trash"
                label="Supprimer"
                onPress={remove}
                style={styles.fill}
              />
            </View>
          ) : (
            <View style={[styles.note, { backgroundColor: c.surfaceSunken }]}>
              <Icon name="lock" color={c.inkMuted} />
              <Txt v="bodySm" style={styles.fill}>
                <Txt v="label">Lecture seule.</Txt> Cette recette a été créée sur un autre appareil.
                Tu peux la cuisiner et l’ajouter au planning, mais pas la modifier.
              </Txt>
            </View>
          )}

          <View style={[styles.card, styles.servings, cardColors(c)]}>
            <View>
              <Txt v="label">Portions</Txt>
              <Txt v="bodySm" color="inkMuted">
                Recette prévue pour {recipe.defaultServings}
              </Txt>
            </View>
            <ServingsStepper value={servings} onChange={setServings} />
          </View>

          <View style={styles.group}>
            <Txt v="titleMd">Ingrédients</Txt>
            <View style={[styles.card, cardColors(c)]}>
              {recipe.ingredients.map((line, index) => (
                <View
                  key={index}
                  style={[
                    styles.line,
                    index > 0 && { borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth },
                  ]}>
                  <Txt style={styles.fill}>{names.get(line.ingredientId)}</Txt>
                  <Txt v="quantity">
                    {formatRecipeQuantity(
                      line.quantity,
                      line.unit,
                      recipe.defaultServings,
                      servings,
                    )}
                  </Txt>
                </View>
              ))}
            </View>
          </View>

          {recipe.instructions.length > 0 && (
            <View style={styles.steps}>
              <Txt v="titleMd">Préparation</Txt>
              {recipe.instructions.map((step, index) => (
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
          )}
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
  actions: { flexDirection: 'row', gap: space.s2 },
  note: { flexDirection: 'row', gap: space.s3, padding: space.s3, borderRadius: radius.md },
  card: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  servings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.s3,
    paddingHorizontal: space.s4,
  },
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

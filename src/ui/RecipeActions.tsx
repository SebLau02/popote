import { useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import type { Recipe } from '../domain/types.ts';
import { deleteRecipeImage } from '../services/images';
import { useApp } from '../state/AppProvider.tsx';
import { Icon } from './Icon.tsx';
import { Button, Txt } from './primitives.tsx';
import { radius, space, useColors } from './theme.ts';

/** Modifier et supprimer pour ses recettes, mention « lecture seule » pour les autres. */
export function RecipeActions({ recipe }: { recipe: Recipe }) {
  const { deviceId, run, syncSoon } = useApp();
  const router = useRouter();
  const c = useColors();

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

  if (recipe.ownerDeviceId !== deviceId) {
    return (
      <View style={[styles.note, { backgroundColor: c.surfaceSunken }]}>
        <Icon name="lock" color={c.inkMuted} />
        <Txt v="bodySm" style={styles.fill}>
          <Txt v="label">Lecture seule.</Txt> Cette recette a été créée sur un autre appareil. Tu
          peux la cuisiner et l’ajouter au planning, mais pas la modifier.
        </Txt>
      </View>
    );
  }

  return (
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
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  actions: { flexDirection: 'row', gap: space.s2 },
  note: { flexDirection: 'row', gap: space.s3, padding: space.s3, borderRadius: radius.md },
});

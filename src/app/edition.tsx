import * as Crypto from 'expo-crypto';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import type { RecipeInput } from '../data/store.ts';
import { createPin } from '../data/usecases.ts';
import { formatQuantity } from '../domain/quantities.ts';
import { parseTags } from '../domain/text.ts';
import { AISLES } from '../domain/types.ts';
import { api } from '../services/config.ts';
import { hashPin } from '../services/identity.ts';
import { deleteRecipeImage, pickRecipeImage } from '../services/images.ts';
import { errorMessage, useApp } from '../state/AppProvider.tsx';
import { Icon } from '../ui/Icon.tsx';
import { IngredientSheet, type DraftIngredient } from '../ui/IngredientSheet.tsx';
import { Screen } from '../ui/layout.tsx';
import { PinReveal } from '../ui/PinReveal.tsx';
import { Button, Field, Input, LinkText, Txt } from '../ui/primitives.tsx';
import { RecipeImage, ServingsStepper } from '../ui/recipe.tsx';
import { aisleColors, radius, space, useColors } from '../ui/theme.ts';

export default function Edition() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, deviceId, pinHash, savePin, run, syncSoon } = useApp();
  const router = useRouter();
  const c = useColors();

  const [existing] = useState(() => data.recipes.find((recipe) => recipe.id === id));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [duration, setDuration] = useState(String(existing?.durationMinutes ?? ''));
  const [servings, setServings] = useState(existing?.defaultServings ?? 4);
  const [imagePath, setImagePath] = useState(existing?.imagePath ?? null);
  // La dernière étape reste toujours vide, prête à être remplie.
  const [steps, setSteps] = useState<string[]>([...(existing?.instructions ?? []), '']);
  const [lines, setLines] = useState<DraftIngredient[]>(() =>
    (existing?.ingredients ?? []).flatMap((line) => {
      const ingredient = data.ingredients.find((item) => item.id === line.ingredientId);
      return ingredient
        ? [{ ...ingredient, quantity: line.quantity, unit: line.unit }]
        : [];
    }),
  );
  const [adding, setAdding] = useState(false);
  const [newPin, setNewPin] = useState<{ pin: string; pinHash: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (existing && existing.ownerDeviceId !== deviceId) return <Redirect href="/" />;

  const persist = async (hash: string) => {
    const input: RecipeInput = {
      title: title.trim(),
      defaultServings: servings,
      instructions: steps.map((step) => step.trim()).filter(Boolean),
      imagePath,
      tags: parseTags(tags),
      durationMinutes: Number.parseInt(duration, 10) || null,
      ingredients: lines,
    };
    const recipeId = await run((store) =>
      store.saveRecipe(input, { deviceId, pinHash: hash }, existing?.id),
    );
    if (!recipeId) return;
    syncSoon();
    if (existing?.imagePath && existing.imagePath !== imagePath) {
      deleteRecipeImage(existing.imagePath);
    }
    if (existing) router.back();
    else router.replace(`/recette/${recipeId}`);
  };

  const guard = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      Alert.alert('Action impossible', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    guard(async () => {
      if (pinHash) return persist(pinHash);
      setNewPin(await createPin({ api, randomBytes: Crypto.getRandomBytes, hash: hashPin }));
    });

  const choosePhoto = () =>
    guard(async () => {
      const picked = await pickRecipeImage();
      if (picked) setImagePath(picked);
    });

  const cancel = () => {
    if (imagePath && imagePath !== existing?.imagePath) deleteRecipeImage(imagePath);
    router.back();
  };

  const setStep = (index: number, text: string) => {
    const next = steps.map((step, i) => (i === index ? text : step));
    if (next[next.length - 1] !== '') next.push('');
    setSteps(next);
  };

  if (newPin) {
    return (
      <PinReveal
        pin={newPin.pin}
        busy={busy}
        onBack={() => setNewPin(null)}
        onConfirm={() =>
          void guard(async () => {
            await savePin(newPin.pin, newPin.pinHash);
            await persist(newPin.pinHash);
          })
        }
      />
    );
  }

  return (
    <Screen
      contentStyle={styles.content}
      footer={
        <Button
          label="Enregistrer la recette"
          disabled={busy || !title.trim() || lines.length === 0}
          onPress={() => void save()}
        />
      }>
      <LinkText label="Annuler" onPress={cancel} />
      <Txt v="display">{existing ? 'Modifier la recette' : 'Nouvelle recette'}</Txt>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={imagePath ? 'Changer la photo' : 'Ajouter une photo (facultatif)'}
        onPress={() => void choosePhoto()}
        style={[styles.photo, { borderColor: c.line, backgroundColor: c.surface }]}>
        {imagePath ? (
          <RecipeImage recipe={{ title, imagePath }} letterSize={44} style={styles.preview} />
        ) : (
          <>
            <Icon name="camera" color={c.inkMuted} size={28} />
            <Txt v="label" color="inkMuted">
              Ajouter une photo (facultatif)
            </Txt>
          </>
        )}
      </Pressable>

      <Field label="Titre" value={title} onChangeText={setTitle} />
      <Field
        label="Tags"
        value={tags}
        onChangeText={setTags}
        placeholder="Séparés par des virgules"
      />
      <Field
        label="Durée"
        hint="(en minutes)"
        value={duration}
        onChangeText={(text) => setDuration(text.replace(/\D/g, ''))}
        keyboardType="number-pad"
        placeholder="30"
      />
      <View style={styles.row}>
        <Txt v="label">Portions par défaut</Txt>
        <ServingsStepper value={servings} onChange={setServings} />
      </View>

      <View style={styles.group}>
        <Txt v="titleMd">Ingrédients</Txt>
        {lines.map((line, index) => {
          const { color, background } = aisleColors(c, line.category);
          return (
            <View
              key={index}
              style={[styles.line, { backgroundColor: c.surface, borderColor: c.line }]}>
              <View style={styles.flex}>
                <Txt>{line.name}</Txt>
                <Txt v="caption" style={[styles.aisle, { color, backgroundColor: background }]}>
                  {AISLES.find((aisle) => aisle.key === line.category)!.label}
                </Txt>
              </View>
              <Txt v="quantity">{formatQuantity(line.quantity, line.unit)}</Txt>
              <Button
                small
                variant="ghost"
                icon="x"
                accessibilityLabel={`Retirer ${line.name}`}
                onPress={() => setLines(lines.filter((_, i) => i !== index))}
              />
            </View>
          );
        })}
        <Button
          variant="ghost"
          icon="plus"
          label="Ajouter un ingrédient"
          onPress={() => setAdding(true)}
        />
      </View>

      <View style={styles.group}>
        <Txt v="titleMd">Étapes</Txt>
        {steps.map((step, index) => (
          <View key={index} style={styles.step}>
            <View
              style={[
                styles.number,
                { backgroundColor: step ? c.paprikaSoft : c.surfaceSunken },
              ]}>
              <Txt v="label" color={step ? 'paprikaInk' : 'inkMuted'}>
                {index + 1}
              </Txt>
            </View>
            <Input
              multiline
              accessibilityLabel={`Étape ${index + 1}`}
              value={step}
              onChangeText={(text) => setStep(index, text)}
              placeholder="Décris l'étape suivante…"
              style={styles.flex}
            />
          </View>
        ))}
      </View>

      <IngredientSheet
        visible={adding}
        ingredients={data.ingredients}
        onAdd={(line) => setLines([...lines, line])}
        onClose={() => setAdding(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s5 },
  flex: { flex: 1 },
  photo: {
    height: 140,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s2,
    overflow: 'hidden',
  },
  preview: { alignSelf: 'stretch', flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  group: { gap: space.s2 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    paddingVertical: space.s2,
    paddingHorizontal: space.s3,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  aisle: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.s2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  step: { flexDirection: 'row', gap: space.s3 },
  number: {
    width: 28,
    height: 28,
    marginTop: 10,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

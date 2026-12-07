import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RecipeInput } from '../data/store.ts';
import { normalize, parseQuantity, slugify } from '../domain/text.ts';
import { AISLES, type AisleKey, type Ingredient } from '../domain/types.ts';
import { UNITS, type Unit } from '../domain/units.ts';
import { ModalSheet } from './layout.tsx';
import { Button, Chip, Field, LinkText, Txt } from './primitives.tsx';
import { space } from './theme.ts';

export type DraftIngredient = RecipeInput['ingredients'][number];

export function IngredientSheet({
  visible,
  ingredients,
  onAdd,
  onClose,
}: {
  visible: boolean;
  ingredients: Ingredient[];
  onAdd: (line: DraftIngredient) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<Unit>('g');
  const [picked, setCategory] = useState<AisleKey>('pantry');

  // Un ingrédient déjà connu garde son rayon.
  const known = ingredients.find((item) => item.id === slugify(name));
  const category = known?.category ?? picked;
  const query = normalize(name);
  const suggestions =
    query && !known
      ? ingredients.filter((item) => normalize(item.name).includes(query)).slice(0, 6)
      : [];

  const add = () => {
    onAdd({ name: known?.name ?? name.trim(), category, quantity: parseQuantity(quantity), unit });
    setName('');
    setQuantity('');
    onClose();
  };

  return (
    <ModalSheet visible={visible} onClose={onClose}>
      <View style={styles.row}>
        <Txt v="titleMd">Ajouter un ingrédient</Txt>
        <LinkText label="Annuler" onPress={onClose} />
      </View>
      <Field label="Ingrédient" value={name} onChangeText={setName} placeholder="Ex. tomate" />
      {suggestions.length > 0 && (
        <View style={styles.chips}>
          {suggestions.map((item) => (
            <Chip
              key={item.id}
              label={item.name}
              selected={false}
              onPress={() => setName(item.name)}
            />
          ))}
        </View>
      )}
      <Field
        label="Quantité"
        hint="(pour les portions par défaut)"
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="decimal-pad"
      />
      <View style={styles.group}>
        <Txt v="label">Unité</Txt>
        <View style={styles.chips}>
          {UNITS.map((value) => (
            <Chip
              key={value}
              label={value || '—'}
              selected={unit === value}
              onPress={() => setUnit(value)}
            />
          ))}
        </View>
      </View>
      <View style={styles.group}>
        <Txt v="label">Rayon</Txt>
        <View style={styles.chips}>
          {AISLES.map((aisle) => (
            <Chip
              key={aisle.key}
              label={aisle.label}
              selected={category === aisle.key}
              onPress={() => setCategory(aisle.key)}
            />
          ))}
        </View>
      </View>
      <Button icon="plus" label="Ajouter" disabled={!slugify(name)} onPress={add} />
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  group: { gap: space.s2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
});

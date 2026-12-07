import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { parseQuantity } from '../domain/text.ts';
import { AISLES, type AisleKey } from '../domain/types.ts';
import type { Unit } from '../domain/units.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Sheet } from '../ui/layout.tsx';
import { Button, Chip, Field, LinkText, Txt } from '../ui/primitives.tsx';
import { space } from '../ui/theme.ts';

const UNITS: Unit[] = ['', 'pièce', 'g', 'kg', 'cl', 'L'];

export default function AjoutArticle() {
  const { run } = useApp();
  const router = useRouter();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<Unit>('');
  const [category, setCategory] = useState<AisleKey>('other');

  const add = () => {
    void run((store) =>
      store.addManualItem({ name, quantity: parseQuantity(quantity), unit, category }),
    );
    router.back();
  };

  return (
    <Sheet onClose={() => router.back()}>
      <View style={styles.row}>
        <Txt v="titleMd">Ajouter un article</Txt>
        <LinkText label="Annuler" onPress={() => router.back()} />
      </View>
      <Field label="Article" value={name} onChangeText={setName} placeholder="Ex. éponges, café…" />
      <Field
        label="Quantité"
        hint="(facultatif)"
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="decimal-pad"
        placeholder="1"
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
      <Txt v="bodySm" color="inkMuted">
        {"L'article apparaîtra dans le rayon choisi avec le badge « Ajout manuel »."}
      </Txt>
      <Button icon="plus" label="Ajouter à la liste" disabled={!name.trim()} onPress={add} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  group: { gap: space.s2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
});

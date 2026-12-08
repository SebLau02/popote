import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatDuration } from '../domain/quantities.ts';
import type { Recipe } from '../domain/types.ts';
import { imageUri } from '../services/images';
import { Icon } from './Icon.tsx';
import { Badge, Button, Txt } from './primitives.tsx';
import { fonts, radius, space, useColors } from './theme.ts';

/** Photo de la recette, ou son initiale à défaut. */
export function RecipeImage({
  recipe,
  letterSize,
  style,
}: {
  recipe: Pick<Recipe, 'title' | 'imagePath'>;
  letterSize: number;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <View style={[styles.media, { backgroundColor: c.paprikaSoft }, style]}>
      {recipe.imagePath ? (
        <Image source={{ uri: imageUri(recipe.imagePath) }} style={StyleSheet.absoluteFill} />
      ) : (
        <Txt
          color="paprikaInk"
          importantForAccessibility="no"
          style={{
            fontFamily: fonts.display,
            fontSize: letterSize,
            lineHeight: letterSize * 1.25,
          }}>
          {recipe.title.trim().charAt(0).toUpperCase()}
        </Txt>
      )}
    </View>
  );
}

export function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <View style={styles.tags}>
      {tags.map((tag) => (
        <Badge key={tag}>{tag}</Badge>
      ))}
    </View>
  );
}

export function RecipeCard({
  recipe,
  added,
  onPress,
  onTogglePlan,
}: {
  recipe: Recipe;
  added: boolean;
  onPress: () => void;
  onTogglePlan: () => void;
}) {
  const c = useColors();
  const duration = formatDuration(recipe.durationMinutes);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.surface, borderColor: c.line, boxShadow: c.shadowCard },
      ]}>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.cardPress}>
        <RecipeImage recipe={recipe} letterSize={44} style={styles.cardMedia} />
        <View style={styles.cardBody}>
          <Txt v="headline">{recipe.title}</Txt>
          <View style={styles.meta}>
            {duration !== '' && (
              <View style={styles.metaItem}>
                <Icon name="clock" color={c.inkMuted} size={15} />
                <Txt v="bodySm" color="inkMuted">
                  {duration}
                </Txt>
              </View>
            )}
            <View style={styles.metaItem}>
              <Icon name="users" color={c.inkMuted} size={15} />
              <Txt v="bodySm" color="inkMuted">
                {recipe.defaultServings} pers.
              </Txt>
            </View>
          </View>
          <TagList tags={recipe.tags} />
        </View>
      </Pressable>
      {/* Posé sur la photo, hors de la zone cliquable de la carte. */}
      <View style={styles.addAnchor}>
        <Button
          small
          icon={added ? 'check' : 'plus'}
          variant={added ? 'secondary' : 'primary'}
          accessibilityLabel={added ? 'Retirer du planning' : 'Ajouter au planning'}
          onPress={onTogglePlan}
          style={styles.add}
        />
      </View>
    </View>
  );
}

export function ServingsStepper({
  value,
  onChange,
  min = 1,
  max = 12,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  const c = useColors();
  const step = (delta: number, label: string) => {
    const disabled = delta < 0 ? value <= min : value >= max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(value + delta)}
        hitSlop={4}
        style={[styles.stepButton, { backgroundColor: c.surfaceSunken }]}>
        <Icon
          name={delta < 0 ? 'minus' : 'plus'}
          color={disabled ? c.inkDisabled : c.ink}
          size={18}
          strokeWidth={2.4}
        />
      </Pressable>
    );
  };
  return (
    <View style={[styles.stepper, { backgroundColor: c.surface, borderColor: c.line }]}>
      {step(-1, 'Retirer une portion')}
      <View style={styles.stepValue} accessibilityLiveRegion="polite">
        <Txt v="quantity">{value}</Txt>
        <Txt v="bodySm" color="inkMuted" style={styles.stepUnit}>
          {value > 1 ? 'portions' : 'portion'}
        </Txt>
      </View>
      {step(1, 'Ajouter une portion')}
    </View>
  );
}

const styles = StyleSheet.create({
  media: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  card: { flex: 1, borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  cardPress: { flex: 1 },
  cardMedia: { aspectRatio: 4 / 3 },
  addAnchor: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    aspectRatio: 4 / 3,
    pointerEvents: 'box-none',
  },
  add: { position: 'absolute', right: space.s2, bottom: space.s2 },
  cardBody: { padding: space.s3, paddingBottom: space.s4, gap: 6 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.s3 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s1,
    padding: space.s1,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 64, alignItems: 'center' },
  stepUnit: { fontSize: 12, lineHeight: 14 },
});

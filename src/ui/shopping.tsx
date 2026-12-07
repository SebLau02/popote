import { Pressable, StyleSheet, View } from 'react-native';

import { AISLES, type AisleKey } from '../domain/types.ts';
import { Icon } from './Icon.tsx';
import { Badge, Txt } from './primitives.tsx';
import { aisleColors, fonts, radius, space, useColors } from './theme.ts';

export function AisleHeader({ aisle, count }: { aisle: AisleKey; count: number }) {
  const c = useColors();
  const { color, background } = aisleColors(c, aisle);
  const label = AISLES.find((item) => item.key === aisle)!.label;
  return (
    <View accessibilityRole="header" style={[styles.aisle, { backgroundColor: background }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Txt v="caption" style={[styles.aisleLabel, { color }]}>
        {label}
      </Txt>
      <Txt v="label" style={{ color }}>
        {count}
      </Txt>
    </View>
  );
}

export function ShoppingItem({
  name,
  quantity,
  source,
  custom,
  checked,
  onToggle,
  onRemove,
}: {
  name: string;
  quantity: string;
  source: string;
  custom: boolean;
  checked: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  const c = useColors();
  const struck = checked && { color: c.inkDisabled, textDecorationLine: 'line-through' as const };
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={[styles.item, { backgroundColor: c.surface, borderBottomColor: c.line }]}>
      <View
        style={[
          styles.check,
          { borderColor: checked ? c.herb : c.line, backgroundColor: checked ? c.herb : c.surface },
        ]}>
        {checked && <Icon name="check" color={c.onHerb} size={16} strokeWidth={3} />}
      </View>
      <View style={styles.main}>
        <Txt style={[styles.name, struck]}>{name}</Txt>
        {(custom || source !== '') && (
          <View style={styles.sub}>
            {custom && <Badge tone="saffron">Ajout manuel</Badge>}
            {source !== '' && (
              <Txt v="bodySm" color="inkMuted" numberOfLines={1} style={styles.source}>
                {source}
              </Txt>
            )}
          </View>
        )}
      </View>
      {quantity !== '' && (
        <Txt v="quantity" style={struck}>
          {quantity}
        </Txt>
      )}
      {onRemove && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Supprimer ${name}`}
          onPress={onRemove}
          hitSlop={12}>
          <Icon name="x" color={c.inkMuted} size={18} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  aisle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    paddingVertical: 6,
    paddingHorizontal: space.s3,
    borderRadius: radius.sm,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  aisleLabel: { flex: 1, fontFamily: fonts.bold },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    minHeight: 48,
    paddingVertical: space.s2,
    paddingHorizontal: space.s3,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: radius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  sub: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  source: { flexShrink: 1, fontSize: 13, lineHeight: 18 },
});

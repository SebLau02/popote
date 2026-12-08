import { StyleSheet, View } from 'react-native';

import { useApp } from '../state/AppProvider.tsx';
import type { useShoppingList } from '../state/useShoppingList.ts';
import { AisleHeader, ShoppingItem } from './shopping.tsx';
import { radius, space, useColors } from './theme.ts';

export function AisleList({ group }: { group: ReturnType<typeof useShoppingList>['groups'][number] }) {
  const { run } = useApp();
  const c = useColors();
  return (
    <View style={styles.group}>
      <AisleHeader aisle={group.aisle} count={group.items.length} />
      <View style={[styles.list, { borderColor: c.line }]}>
        {group.items.map((item) => (
          <ShoppingItem
            key={item.id}
            name={item.name}
            quantity={item.quantity}
            source={item.source}
            custom={item.ingredientId === null}
            checked={item.isChecked}
            onToggle={() => void run((store) => store.setChecked(item.id, !item.isChecked))}
            onRemove={
              item.ingredientId === null
                ? () => void run((store) => store.removeManualItem(item.id))
                : undefined
            }
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.s2 },
  list: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
});

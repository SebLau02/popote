import { Children, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space } from '../ui/theme.ts';

/** Autant de colonnes égales que la largeur le permet. */
export function Grid({ minWidth, children }: { minWidth: number; children: ReactNode }) {
  const [width, setWidth] = useState(0);
  const columns = Math.max(1, Math.floor((width + space.s4) / (minWidth + space.s4)));
  // Un pixel de marge : la largeur mesurée est arrondie, la dernière colonne passerait à la ligne.
  const cell = Math.floor((width - 1 - space.s4 * (columns - 1)) / columns);
  return (
    <View style={styles.grid} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 &&
        Children.map(children, (child) => <View style={{ width: cell }}>{child}</View>)}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s4 },
});

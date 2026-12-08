import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useColors } from './theme.ts';

const MAX_WIDTH = 480;

export const useContentWidth = () => Math.min(useWindowDimensions().width, MAX_WIDTH);

/** Sur grand écran, l'app garde une largeur de téléphone, centrée. */
export function Frame({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.page, { backgroundColor: c.surfaceSunken }]}>
      <View style={styles.app}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center' },
  app: { flex: 1, width: '100%', maxWidth: MAX_WIDTH },
});

import { StyleSheet, View } from 'react-native';

import { PIN_LENGTH } from '../domain/pin.ts';
import { Txt } from './primitives.tsx';
import { radius, space, useColors } from './theme.ts';

/** Cases du code : points à la saisie, chiffres quand on le communique. */
export function PinCells({
  filled,
  digits,
  error = false,
}: {
  filled: number;
  digits?: string;
  error?: boolean;
}) {
  const c = useColors();
  return (
    <View style={styles.pin}>
      {Array.from({ length: PIN_LENGTH }, (_, index) => {
        const active = !digits && index === filled;
        return (
          <View
            key={index}
            style={[
              styles.pinCell,
              {
                backgroundColor: active ? c.surface : c.surfaceSunken,
                borderColor: error ? c.danger : active ? c.paprika : 'transparent',
              },
            ]}>
            {digits ? (
              <Txt v="titleLg">{digits[index]}</Txt>
            ) : (
              index < filled && <View style={[styles.pinDot, { backgroundColor: c.ink }]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pin: { flexDirection: 'row', justifyContent: 'center', gap: space.s2 },
  pinCell: {
    width: 44,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: { width: 12, height: 12, borderRadius: 6 },
});

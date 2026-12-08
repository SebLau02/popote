import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon.tsx';
import { Screen } from './layout.tsx';
import { PinCells } from './PinCells.tsx';
import { Button, LinkText, Txt } from './primitives.tsx';
import { radius, space, useColors } from './theme.ts';

/** Communique le code généré ; il reste consultable dans les paramètres. */
export function PinReveal({
  pin,
  busy,
  onConfirm,
  onBack,
}: {
  pin: string;
  busy: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const c = useColors();
  return (
    <Screen
      contentStyle={styles.content}
      footer={<Button label="J'ai noté mon code" disabled={busy} onPress={onConfirm} />}>
      <LinkText label="Retour" onPress={onBack} />
      <View style={[styles.lock, { backgroundColor: c.paprikaSoft }]}>
        <Icon name="lock" color={c.paprikaInk} size={28} strokeWidth={2} />
      </View>
      <View style={styles.text}>
        <Txt v="titleLg">Protège tes recettes</Txt>
        <Txt color="inkMuted">
          {
            "C'est ta première recette. Note ce code : il te permettra de retrouver le droit de modifier tes recettes si tu changes de téléphone. Tu pourras le revoir dans Paramètres."
          }
        </Txt>
      </View>
      <PinCells filled={pin.length} digits={pin} />
      <Txt v="bodySm" color="inkMuted" style={styles.center}>
        Ton code est conservé chiffré sur ce téléphone.
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s5 },
  lock: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { gap: space.s2 },
  center: { textAlign: 'center' },
});

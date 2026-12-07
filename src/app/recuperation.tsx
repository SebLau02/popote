import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { recoverWithPin } from '../data/usecases.ts';
import { PIN_LENGTH } from '../domain/pin.ts';
import { plural } from '../domain/quantities.ts';
import { buildRecoveryMailto } from '../domain/recoveryMail.ts';
import { api, DEVELOPER_EMAIL } from '../services/config.ts';
import { hashPin } from '../services/identity.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Icon } from '../ui/Icon.tsx';
import { PinCells, Screen } from '../ui/layout.tsx';
import { Button, LinkText, Txt } from '../ui/primitives.tsx';
import { radius, space, useColors } from '../ui/theme.ts';

export default function Recuperation() {
  const { data, deviceId, savePin, run } = useApp();
  const router = useRouter();
  const c = useColors();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [pin, setPin] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const readOnly = data.recipes.filter((recipe) => recipe.ownerDeviceId !== deviceId);
  const recipe = readOnly.find((item) => item.id === selected) ?? readOnly[0];
  const card = [styles.card, { backgroundColor: c.surface, borderColor: c.line }];

  const recover = async (value: string) => {
    setBusy(true);
    const pinHash = await hashPin(value);
    const result = await run((store) => recoverWithPin(store, api, deviceId, pinHash));
    if (result && result.found > 0) {
      await savePin(value, pinHash);
      const { claimed } = result;
      setStatus({
        ok: true,
        text:
          claimed > 0
            ? `${plural(claimed, 'recette')} ${claimed > 1 ? 'récupérées' : 'récupérée'}`
            : 'Tes recettes sont déjà sur ce téléphone',
      });
    } else if (result) {
      setStatus({ ok: false, text: 'Aucune recette trouvée pour ce code' });
    }
    setBusy(false);
  };

  const type = (text: string) => {
    const value = text.replace(/\D/g, '').slice(0, PIN_LENGTH);
    setPin(value);
    setStatus(null);
    if (value.length === PIN_LENGTH) {
      input.current?.blur();
      void recover(value);
    }
  };

  const download = async () => {
    setBusy(true);
    await run(async (store) => {
      if (api) await store.importCatalog(await api.fetchRecipes(), deviceId);
    });
    setBusy(false);
  };

  const sendMail = async () => {
    if (!recipe) return;
    const url = buildRecoveryMailto({
      to: DEVELOPER_EMAIL,
      deviceId,
      recipeId: recipe.id,
      title: recipe.title,
    });
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Aucune application e-mail', `Écris à ${DEVELOPER_EMAIL}.`);
    }
  };

  return (
    <Screen>
      <LinkText label="Paramètres" onPress={() => router.back()} />
      <Txt v="titleLg">Récupérer mes recettes</Txt>

      <View style={card}>
        <View style={styles.heading}>
          <Txt v="headline">{"J'ai mon code PIN"}</Txt>
          <Txt v="bodySm" color="inkMuted">
            Les recettes créées avec ce code redeviennent modifiables sur ce téléphone.
          </Txt>
        </View>
        <Pressable
          accessibilityLabel="Saisir le code PIN"
          onPress={() => input.current?.focus()}>
          <PinCells filled={pin.length} error={status?.ok === false} />
        </Pressable>
        <TextInput
          ref={input}
          value={pin}
          onChangeText={type}
          editable={!busy}
          keyboardType="number-pad"
          maxLength={PIN_LENGTH}
          secureTextEntry
          caretHidden
          style={styles.hidden}
        />
        {status && (
          <View
            accessibilityLiveRegion="polite"
            style={[styles.status, { backgroundColor: status.ok ? c.herbSoft : c.surfaceSunken }]}>
            <Icon name={status.ok ? 'check' : 'x'} color={status.ok ? c.herb : c.danger} size={18} />
            <Txt v="label" color={status.ok ? 'herb' : 'danger'}>
              {status.text}
            </Txt>
          </View>
        )}
      </View>

      <View style={card}>
        <View style={styles.heading}>
          <Txt v="headline">{"J'ai oublié mon code"}</Txt>
          <Txt v="bodySm" color="inkMuted">
            Choisis une de tes anciennes recettes. Un e-mail pré-rempli sera préparé pour demander
            le transfert manuel.
          </Txt>
        </View>
        <Button
          small
          variant="ghost"
          icon="cloud"
          label="Télécharger les recettes sauvegardées"
          disabled={!api || busy}
          onPress={() => void download()}
        />
        {readOnly.length === 0 ? (
          <Txt v="bodySm" color="inkMuted">
            Aucune recette en lecture seule sur ce téléphone.
          </Txt>
        ) : (
          <View accessibilityRole="radiogroup">
            <Txt v="caption" color="inkMuted">
              Recettes en lecture seule
            </Txt>
            {readOnly.map((item) => {
              const active = item.id === recipe?.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => setSelected(item.id)}
                  style={[styles.option, { borderBottomColor: c.line }]}>
                  <View style={[styles.radio, { borderColor: active ? c.paprika : c.line }]}>
                    {active && <View style={[styles.radioDot, { backgroundColor: c.paprika }]} />}
                  </View>
                  <Txt style={styles.flex}>{item.title}</Txt>
                </Pressable>
              );
            })}
          </View>
        )}
        <Button
          variant="secondary"
          icon="mail"
          label="Préparer l'e-mail"
          disabled={!recipe}
          onPress={() => void sendMail()}
        />
        <Txt v="bodySm" color="inkMuted">
          Contient : identifiant de ce téléphone, identifiant et titre de la recette choisie.
        </Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.s4, gap: space.s3 },
  heading: { gap: space.s1 },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    paddingVertical: space.s2,
    paddingHorizontal: space.s3,
    borderRadius: radius.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    minHeight: 44,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
});

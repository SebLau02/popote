import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { createPin } from '../../data/usecases.ts';
import { api, BACKUP_INTERVAL_DAYS, LATEST_RELEASE_URL } from '../../services/config.ts';
import { hashPin } from '../../services/identity.ts';
import { errorMessage, useApp } from '../../state/AppProvider.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { Screen } from '../../ui/layout.tsx';
import { Badge, Button, Txt } from '../../ui/primitives.tsx';
import { radius, space, useColors } from '../../ui/theme.ts';

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  const day = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const time = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${day} à ${time}`;
};

export default function Parametres() {
  const { data, deviceId, pinHash, pin, savePin, run, sync, syncSoon } = useApp();
  const router = useRouter();
  const c = useColors();
  const [busy, setBusy] = useState(false);
  const [pinShown, setPinShown] = useState(false);

  // Le code est de nouveau masqué dès qu'on quitte l'écran.
  useFocusEffect(useCallback(() => () => setPinShown(false), []));

  const mine = data.recipes.filter((recipe) => recipe.ownerDeviceId === deviceId).length;
  const { isDirty, lastBackupAt } = data.sync;
  const card = [styles.card, { backgroundColor: c.surface, borderColor: c.line }];
  const divider = { borderBottomColor: c.line, borderBottomWidth: StyleSheet.hairlineWidth };

  const backup = async () => {
    setBusy(true);
    try {
      const result = await sync();
      Alert.alert(result === 'sent' ? 'Sauvegarde effectuée' : 'Tout est à jour');
    } catch (error) {
      Alert.alert('Sauvegarde impossible', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const renewPin = async () => {
    setBusy(true);
    try {
      const next = await createPin({ api, randomBytes: Crypto.getRandomBytes, hash: hashPin });
      await run(async (store) => {
        await store.changePin(deviceId, next.pinHash);
        await savePin(next.pin, next.pinHash);
      });
      syncSoon();
    } catch (error) {
      Alert.alert('Nouveau code impossible', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const confirmRenewPin = () =>
    Alert.alert(
      'Générer un nouveau code ?',
      "L'ancien code ne fonctionnera plus. Le nouveau sera appliqué à toutes tes recettes.",
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Générer', onPress: () => void renewPin() },
      ],
    );

  const openLatestRelease = async () => {
    try {
      await Linking.openURL(LATEST_RELEASE_URL);
    } catch {
      Alert.alert('Ouverture impossible', LATEST_RELEASE_URL);
    }
  };

  return (
    <Screen contentStyle={styles.content}>
      <Txt v="display">Paramètres</Txt>

      <View style={styles.section}>
        <Txt v="caption" color="inkMuted">
          Sauvegarde
        </Txt>
        <View style={[card, styles.block]}>
          <View style={styles.between}>
            <Txt v="headline">État</Txt>
            {!api ? (
              <Badge>Non configurée</Badge>
            ) : isDirty ? (
              <Badge tone="saffron" icon="cloud">
                Modifications en attente
              </Badge>
            ) : (
              <Badge tone="herb" icon="check">
                À jour
              </Badge>
            )}
          </View>
          <Txt v="bodySm" color="inkMuted">
            {api
              ? `${
                  lastBackupAt
                    ? `Dernière sauvegarde le ${formatDate(lastBackupAt)}.`
                    : "Aucune sauvegarde pour l'instant."
                } Envoi à l'ouverture de l'application et tous les ${BACKUP_INTERVAL_DAYS} jours, uniquement s'il y a des changements.`
              : "La sauvegarde en ligne n'est pas encore configurée : les recettes restent sur ce téléphone."}
          </Txt>
          <Button
            variant="secondary"
            icon="refresh"
            label="Sauvegarder maintenant"
            disabled={!api || busy}
            onPress={() => void backup()}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Txt v="caption" color="inkMuted">
          Mes recettes
        </Txt>
        <View style={card}>
          <View style={[styles.between, styles.row, divider]}>
            <Txt>Créées sur cet appareil</Txt>
            <Txt v="quantity">{mine}</Txt>
          </View>
          <View style={[styles.between, styles.row, divider]}>
            <Txt>Code PIN</Txt>
            {pin ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={pinShown ? 'Masquer le code' : 'Afficher le code'}
                onPress={() => setPinShown(!pinShown)}
                hitSlop={12}
                style={styles.pin}>
                <Txt v="quantity">{pinShown ? pin : '•'.repeat(pin.length)}</Txt>
                <Icon name={pinShown ? 'eyeOff' : 'eye'} color={c.inkMuted} />
              </Pressable>
            ) : pinHash ? (
              <Badge tone="herb" icon="check">
                Défini
              </Badge>
            ) : (
              <Badge>Pas encore</Badge>
            )}
          </View>
          {pinHash && (
            <View style={divider}>
              <Button
                variant="ghost"
                icon="refresh"
                label="Nouveau code"
                disabled={busy}
                onPress={confirmRenewPin}
              />
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/recuperation')}
            style={[styles.between, styles.row]}>
            <View style={styles.flex}>
              <Txt v="headline">Récupérer mes recettes</Txt>
              <Txt v="bodySm" color="inkMuted">
                Après un changement de téléphone
              </Txt>
            </View>
            <Icon name="chevron" color={c.inkMuted} />
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Txt v="caption" color="inkMuted">
          Application
        </Txt>
        <View style={card}>
          <Pressable
            accessibilityRole="link"
            onPress={() => void openLatestRelease()}
            style={[styles.between, styles.row]}>
            <View style={styles.flex}>
              <Txt v="headline">Télécharger la dernière version</Txt>
              <Txt v="bodySm" color="inkMuted">
                Page des mises à jour sur GitHub
              </Txt>
            </View>
            <Icon name="chevron" color={c.inkMuted} />
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Txt v="caption" color="inkMuted">
          Cet appareil
        </Txt>
        <View style={[styles.device, { backgroundColor: c.surfaceSunken }]}>
          <Txt v="bodySm" color="inkMuted">
            Identifiant
          </Txt>
          <Txt v="bodySm" selectable>
            {deviceId}
          </Txt>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s5 },
  flex: { flex: 1 },
  section: { gap: space.s2 },
  card: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  block: { padding: space.s4, gap: space.s3 },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s3,
  },
  pin: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  row: { minHeight: 52, paddingVertical: space.s3, paddingHorizontal: space.s4 },
  device: { borderRadius: radius.md, paddingVertical: space.s3, paddingHorizontal: space.s4 },
});

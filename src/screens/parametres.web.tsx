import { useState } from 'react';

import { demoStore } from '../data/demoStore.ts';
import { NO_FILTERS } from '../domain/filter.ts';
import { useApp } from '../state/AppProvider.tsx';
import { Screen } from '../ui/layout.tsx';
import { Button, Txt } from '../ui/primitives.tsx';

export default function ParametresDemo() {
  const { refresh, setFilters } = useApp();
  const [done, setDone] = useState(false);

  const reset = async () => {
    demoStore.reset();
    setFilters(NO_FILTERS);
    await refresh();
    setDone(true);
  };

  return (
    <Screen>
      <Txt v="display">Paramètres</Txt>
      <Txt color="inkMuted">
        Version de démonstration : les recettes sont fictives et rien n’est enregistré.
      </Txt>
      <Button icon="refresh" label="Réinitialiser la démo" onPress={() => void reset()} />
      {done && (
        <Txt v="bodySm" color="herb">
          Démo réinitialisée.
        </Txt>
      )}
    </Screen>
  );
}

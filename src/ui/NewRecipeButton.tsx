import { useRouter } from 'expo-router';

import { Button } from './primitives.tsx';

export function NewRecipeButton() {
  const router = useRouter();
  return (
    <Button
      icon="plus"
      accessibilityLabel="Créer une recette"
      onPress={() => router.push('/edition')}
    />
  );
}

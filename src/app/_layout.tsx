import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider } from '../state/AppProvider.tsx';
import { Frame } from '../ui/frame';
import { useColors } from '../ui/theme.ts';

void SplashScreen.preventAutoHideAsync();

const hideSplash = () => SplashScreen.hide();

export default function RootLayout() {
  const c = useColors();
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Fraunces_600SemiBold,
  });
  if (!fontsLoaded && !fontError) return null;

  const modal = {
    presentation: 'transparentModal',
    animation: 'fade',
    contentStyle: { backgroundColor: 'transparent' },
  } as const;

  return (
    <SafeAreaProvider>
      <Frame>
        <AppProvider onReady={hideSplash}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="hasard" options={modal} />
            <Stack.Screen name="article" options={modal} />
          </Stack>
        </AppProvider>
      </Frame>
    </SafeAreaProvider>
  );
}

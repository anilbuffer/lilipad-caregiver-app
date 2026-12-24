import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PhoneFrame, useWideWeb } from '@/components/PhoneFrame';
import { StoreProvider } from '@/store';
import { colors } from '@/theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  const framed = useWideWeb();

  // In a wide browser window the app is shown at phone size, inside a phone frame.
  if (framed) return <PhoneFrame />;

  // Until Inter is ready show the dark teal of the splash, so the text never flashes in another font.
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: colors.header }} />;

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.header } }} />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RecordingBar } from '@/components/RecordingBar';
import { RecordingsProvider } from '@/recordings';
import { StoreProvider } from '@/store';
import { colors } from '@/theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  // Until Inter is ready show the dark teal of the splash, so the text never flashes in another font.
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: colors.header }} />;

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <RecordingsProvider>
          <StatusBar style="light" />
          {/* Shown on every screen while a recording runs. */}
          <RecordingBar />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.header },
              // A new screen slides in from the right and the old one slides back out the same way,
              // on both phones. Swiping from the left edge goes back, and replacing a screen (signing
              // in) moves forward like a push instead of cutting.
              animation: 'slide_from_right',
              animationTypeForReplace: 'push',
              gestureEnabled: true,
            }}
          />
        </RecordingsProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

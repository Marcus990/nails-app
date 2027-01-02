import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PhotoDraftProvider } from '@/features/photo/PhotoDraftProvider';
import { LibraryProvider } from '@/library';
import { navigationColors, useAppFonts, useTheme, useThemeName } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const navigationThemes = { light: DefaultTheme, dark: DarkTheme };

/** Gives screens opened by a deep link a way back to the tabs. */
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const colors = useTheme();
  const isReady = useAppFonts();

  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);

  const theme = { ...navigationThemes[useThemeName()], colors: navigationColors(colors) };

  if (!isReady) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <LibraryProvider>
        <PhotoDraftProvider>
          <ThemeProvider value={theme}>
            <StatusBar style="auto" />
            {/* Screens draw their own title, so the header only holds the back button. */}
            <Stack
              screenOptions={{
                title: '',
                headerShadowVisible: false,
                headerBackButtonDisplayMode: 'minimal',
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
          </ThemeProvider>
        </PhotoDraftProvider>
      </LibraryProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

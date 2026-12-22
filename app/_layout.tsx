import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "expo-router/react-navigation";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import Head from "expo-router/head";
import * as SplashScreen from "expo-splash-screen";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState, type ReactNode } from "react";
import "react-native-reanimated";
import "@/src/features/notifications/infrastructure/handlers/notifications-handler";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/src/shared/infrastructure/query/query-client";

import { useColorScheme } from "@/components/useColorScheme";
import { ServiceWorkerUpdatePrompt } from "@/components/ServiceWorkerUpdatePrompt";
import { ExpoUpdatePrompt } from "@/components/ExpoUpdatePrompt";
import {
  readAuthSnapshot,
  saveAuthSnapshot,
} from "@/src/features/auth/infrastructure/offline-auth-snapshot";
import { useIsOnline } from "@/src/shared/hooks/useIsOnline";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { ActivityIndicator, View } from "react-native";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error(
    "Agrega EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY al archivo .env.local",
  );
}

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from "expo-router";

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: "(tabs)",
};
import { CaptureProvider } from "@/src/features/capture/context/CaptureContext";
import { FiscalInfoFlowProvider } from "@/src/features/fiscal-info/context/FiscalInfoFlowContext";
import { PushNotificationsProvider } from "@/src/features/notifications/context/PushNotificationsProvider";
import { StripePaymentProvider } from "@/src/features/pricing/infrastructure/providers/StripePaymentProvider";

import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import "@/global.css";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 500, fade: true });
WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <SafeAreaProvider>
      <ClerkProvider
        publishableKey={publishableKey}
        tokenCache={tokenCache}
        prefetchUI={false}>
        <GluestackUIProvider mode="light">
          <QueryClientProvider client={queryClient}>
            <StripePaymentProvider>
              <ThemeProvider
                value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
                <FiscalInfoFlowProvider>
                  <CaptureProvider>
                    <PushNotificationsProvider>
                      <Head>
                        <title>BillScan</title>
                        <meta
                          name="description"
                          content="Escanea y gestiona tus facturas de forma rápida."
                        />
                      </Head>
                      <AuthGate>
                        <Stack>
                          <Stack.Screen
                            name="(tabs)"
                            options={{ headerShown: false }}
                          />
                          <Stack.Screen
                            name="pricing"
                            options={{ headerShown: false}}
                          />
                          <Stack.Screen
                            name="subscription"
                            options={{ headerShown: false }}
                          />
                          <Stack.Screen
                            name="login"
                            options={{ headerShown: false }}
                          />
                          <Stack.Screen
                            name="register"
                            options={{ headerShown: false }}
                          />
                          <Stack.Screen
                            name="sso-callback"
                            options={{ headerShown: false, animation: "none" }}
                          />
                          <Stack.Screen
                            name="modal"
                            options={{ presentation: "modal" }}
                          />
                        </Stack>
                      </AuthGate>
                    </PushNotificationsProvider>
                  </CaptureProvider>
                </FiscalInfoFlowProvider>
              </ThemeProvider>
            </StripePaymentProvider>
          </QueryClientProvider>
        </GluestackUIProvider>
      </ClerkProvider>
      <ServiceWorkerUpdatePrompt />
      <ExpoUpdatePrompt />
    </SafeAreaProvider>
  );
}

const OFFLINE_AUTH_LOAD_TIMEOUT_MS = 8000;

function AuthGate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const isOnline = useIsOnline();
  const segments = useSegments();
  const router = useRouter();
  const [fallbackSignedIn, setFallbackSignedIn] = useState<boolean | null>(null);
  const [hasLoadTimedOut, setHasLoadTimedOut] = useState(false);

  const isAuthRoute =
    segments[0] === "login" ||
    segments[0] === "register" ||
    segments[0] === "sso-callback";

  useEffect(() => {
    if (!isLoaded) return;

    saveAuthSnapshot({ signedIn: isSignedIn === true, userId: userId ?? null });
  }, [isLoaded, isSignedIn, userId]);

  useEffect(() => {
    if (isLoaded) {
      setHasLoadTimedOut(false);
      return;
    }

    if (!isOnline) {
      setHasLoadTimedOut(true);
      return;
    }

    const timeout = setTimeout(
      () => setHasLoadTimedOut(true),
      OFFLINE_AUTH_LOAD_TIMEOUT_MS,
    );

    return () => clearTimeout(timeout);
  }, [isLoaded, isOnline]);

  const usingFallback = !isLoaded && hasLoadTimedOut;

  useEffect(() => {
    if (!usingFallback) {
      setFallbackSignedIn(null);
      return;
    }

    setFallbackSignedIn(readAuthSnapshot()?.signedIn ?? false);
  }, [usingFallback]);

  const isReady = isLoaded || (usingFallback && fallbackSignedIn !== null);
  const effectiveSignedIn = isLoaded
    ? isSignedIn === true
    : fallbackSignedIn === true;

  useEffect(() => {
    if (!isReady) return;

    if (!effectiveSignedIn && !isAuthRoute) {
      router.replace("/login");
    } else if (effectiveSignedIn && isAuthRoute) {
      router.replace("/(tabs)");
    }
  }, [isReady, effectiveSignedIn, isAuthRoute, router]);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-[#275fa9]">
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }

  return <>{children}</>;
}

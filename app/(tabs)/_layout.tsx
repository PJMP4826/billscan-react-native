import { AppHeader } from "@/components/AppHeader";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { FiscalInfoCaptureFlow } from "@/src/features/fiscal-info/components/FiscalInfoCaptureFlow";
import { useFiscalInfoSetup } from "@/src/features/fiscal-info/application/useFiscalInfoSetup";
import {
  normalizeIsoDate,
  todayIsoDate,
} from "@/src/features/fiscal-info/application/dates";
import { useFiscalInfoFlow } from "@/src/features/fiscal-info/context/FiscalInfoFlowContext";
import type { FiscalInfoPayload } from "@/src/features/fiscal-info/infrastructure/schemas/fiscal-info.schema";
import { Ionicons } from "@expo/vector-icons";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import React from "react";
import {
  ColorValue,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { CaptureBillingModal } from "@/src/features/capture/components/CaptureBillingModal";
import { CaptureUploadResponseModal } from "@/src/features/capture/components/CaptureUploadResponseModal";
import { WebCaptureModal } from "@/src/features/capture/components/WebCaptureModal";
import { WebScannerModal } from "@/src/features/capture/components/WebScannerModal";
import { useCaptureContext } from "@/src/features/capture/context/CaptureContext";
import { useAppToast } from "@/src/shared/components/AppToast";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function IonIcon(props: { name: IoniconName; color: ColorValue }) {
  return <Ionicons size={24} style={{ marginBottom: -3 }} {...props} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === "web" && width >= 768;
  const {
    triggerCapture,
    webScannerVisible,
    closeWebScanner,
    captureWebFallback,
    completeWebCapture,
  } = useCaptureContext();
  const {
    isOpen: isFiscalFlowOpen,
    open: openFiscalFlow,
    close: closeFiscalFlow,
  } = useFiscalInfoFlow();
  const {
    needsSetup,
    isLoading,
    isFetching,
    isError,
    fiscalInfo,
    refetch,
    submit,
    isSubmitting,
  } = useFiscalInfoSetup({ onSuccess: closeFiscalFlow });
  const appToast = useAppToast();
  const insets = useSafeAreaInsets();

  const handleCameraPress = React.useCallback(async () => {
    let currentFiscalInfo = fiscalInfo;

    if (isLoading || isFetching || isError) {
      const result = await refetch();
      if (result.isError || result.data === undefined) {
        appToast.showError(
          "No se pudieron verificar tus datos fiscales",
          "Intenta de nuevo.",
        );
        return;
      }

      currentFiscalInfo = result.data;
    }

    if (currentFiscalInfo === null) {
      openFiscalFlow();
      return;
    }

    if (currentFiscalInfo === undefined) {
      appToast.showError(
        "No se pudieron verificar tus datos fiscales",
        "Intenta de nuevo.",
      );
      return;
    }

    await triggerCapture();
  }, [
    appToast,
    fiscalInfo,
    isError,
    isFetching,
    isLoading,
    openFiscalFlow,
    refetch,
    triggerCapture,
  ]);

  const fiscalInfoInitialValues = React.useMemo<
    Partial<FiscalInfoPayload> | undefined
  >(() => {
    if (!fiscalInfo) return undefined;

    return {
      rfc: fiscalInfo.rfc,
      razon_social: fiscalInfo.razon_social,
      email: fiscalInfo.email,
      cp: fiscalInfo.cp,
      address: fiscalInfo.address,
      use_cfdi_code_default: fiscalInfo.use_cfdi_default,
      regimenes: fiscalInfo.regimenes.map((regimen) => ({
        code: regimen.code,
        fecha_alta_sat: normalizeIsoDate(regimen.fecha_alta) || todayIsoDate(),
      })),
    };
  }, [fiscalInfo]);

  return (
    <>
      <Tabs
        tabBar={
          isDesktop
            ? (props) => (
                <DesktopSidebar
                  {...props}
                  onCameraPress={handleCameraPress}
                  isDark={colorScheme === "dark"}
                />
              )
            : undefined
        }
        screenOptions={{
          tabBarPosition: isDesktop ? "left" : "bottom",
          tabBarActiveTintColor:
            Colors[colorScheme === "dark" ? "dark" : "light"].tint,
          headerShown: true,
          header: () => <AppHeader />,

          tabBarStyle: {
            height: 80 + insets.bottom,
            paddingTop: 8,
            borderRadius: 26,
            backgroundColor: colorScheme === "dark" ? "#1c1c1e" : "#E8E8E8",
            borderTopWidth: 0,
            paddingBottom: 10 + insets.bottom,
            boxShadow: "0px 6px 12px rgba(0, 0, 0, 0.15)",
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "500",
          },
          tabBarIconStyle: {
            marginTop: 6,
          },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: "Inicio",
            tabBarIcon: ({ color }) => <IonIcon name="grid" color={color} />,
          }}
        />

        <Tabs.Screen
          name="receipts"
          options={{
            title: "Tickets",
            tabBarIcon: ({ color }) => (
              <IonIcon name="receipt-outline" color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="camera"
          options={{
            tabBarLabel: () => null,
            tabBarButton: () => (
              <Pressable
                onPress={handleCameraPress}
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  height: "100%",
                }}>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    backgroundColor: "#1E40AF",
                    justifyContent: "center",
                    alignItems: "center",
                    boxShadow: "0px 2px 3px rgba(0, 0, 0, 0.2)",
                  }}>
                  <FontAwesome name="camera" size={22} color="#ffffff" />
                </View>
              </Pressable>
            ),
          }}
        />

        <Tabs.Screen
          name="invoices"
          options={{
            title: "Reportes",
            tabBarIcon: ({ color }) => (
              <IonIcon name="bar-chart-outline" color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="profile"
          options={{
            title: "Perfil",
            tabBarIcon: ({ color }) => (
              <IonIcon name="person-outline" color={color} />
            ),
          }}
        />
      </Tabs>
      <WebCaptureModal />
      <WebScannerModal
        visible={webScannerVisible}
        onClose={closeWebScanner}
        onFallbackToNativeCamera={captureWebFallback}
        onConfirm={completeWebCapture}
      />
      <CaptureBillingModal />
      <CaptureUploadResponseModal />
      <FiscalInfoCaptureFlow
        visible={isFiscalFlowOpen}
        mode={needsSetup ? "setup" : "update"}
        initialValues={needsSetup ? undefined : fiscalInfoInitialValues}
        onManualSubmit={submit}
        isManualSubmitting={isSubmitting}
        onClose={closeFiscalFlow}
        onSuccess={closeFiscalFlow}
      />
    </>
  );
}

import { AppHeader } from "@/components/AppHeader";
import { PricingScreen } from "@/src/features/pricing/components/PricingScreen";
import { ScreenContainer } from "@/src/shared/components/ScreenContainer";
import { View } from "react-native";

export default function PricingRoute() {
  return (
    <View className="flex-1">
      <AppHeader />
      <ScreenContainer
        title="Planes de facturación"
        showBackButton
        backFallbackHref="/(tabs)/profile"
        contentClassName="pt-0 sm:pt-1 lg:pt-2">
        <PricingScreen />
      </ScreenContainer>
    </View>
  );
}

import { AppHeader } from "@/components/AppHeader";
import { SubscriptionScreen } from "@/src/features/pricing/components/SubscriptionScreen";
import { ScreenContainer } from "@/src/shared/components/ScreenContainer";
import { View } from "react-native";

export default function SubscriptionRoute() {
  return (
    <View className="flex-1">
      <AppHeader />
      <ScreenContainer
        title="Mi suscripción"
        showBackButton
        backFallbackHref="/(tabs)/profile">
        <SubscriptionScreen />
      </ScreenContainer>
    </View>
  );
}

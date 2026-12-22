import { PricingScreen } from "@/src/features/pricing/components/PricingScreen";
import { ScreenContainer } from "@/src/shared/components/ScreenContainer";

export default function PricingRoute() {
  return (
    <ScreenContainer
      title="Planes de facturación"
      showBackButton
      backFallbackHref="/(tabs)/profile">
      <PricingScreen />
    </ScreenContainer>
  );
}

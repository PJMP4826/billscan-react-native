import { Button, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { PlansCarousel } from "@/src/features/pricing/components/PlansCarousel";
import type { PlanDto } from "@/src/features/pricing/application/dtos/plan.dto";
import { usePlans } from "@/src/features/pricing/application/usePlans";
import { getApiErrorMessage } from "@/src/shared/infrastructure/adapters/http-client";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";

export function PricingScreen() {
  const { plans, isLoading, isError, error, refetch } = usePlans();
  const [selectedPlanCode, setSelectedPlanCode] = useState<string | null>(null);
  const selectedPlan = plans.find((plan) => plan.code === selectedPlanCode);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-4 py-6">
        <ActivityIndicator color="#1E40AF" />
        <Text className="text-center text-sm text-slate-500">
          Consultando planes...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-4 py-6">
        <Ionicons name="alert-circle-outline" size={30} color="#e11d48" />
        <Text className="max-w-md text-center text-sm text-rose-600">
          {getApiErrorMessage(error, "No fue posible cargar los planes.")}
        </Text>
        <Button
          onPress={() => void refetch()}
          className="h-auto rounded-full bg-[#1E40AF] px-4 py-2">
          <ButtonText className="text-xs font-semibold text-white">
            Reintentar
          </ButtonText>
        </Button>
      </View>
    );
  }

  if (plans.length === 0) {
    return (
      <View className="flex-1 items-center justify-center px-4 py-6">
        <Text className="max-w-md text-center text-sm text-slate-500">
          No hay planes disponibles por el momento.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <PlansCarousel
        plans={plans}
        selectedPlanCode={selectedPlanCode}
        onChoosePlan={(plan: PlanDto) => setSelectedPlanCode(plan.code)}
        footer={
          selectedPlan ? (
            <Text className="px-4 text-center text-xs leading-4 text-slate-500">
              Seleccionaste el plan {selectedPlan.name}. La contratación estará
              disponible próximamente.
            </Text>
          ) : null
        }
      />
    </View>
  );
}

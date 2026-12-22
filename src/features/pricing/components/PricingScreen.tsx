import { Button, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { PlansCarousel } from "@/src/features/pricing/components/PlansCarousel";
import type { PlanDto } from "@/src/features/pricing/application/dtos/plan.dto";
import { useCheckout } from "@/src/features/pricing/application/useCheckout";
import { usePlans } from "@/src/features/pricing/application/usePlans";
import { PaymentCanceledError } from "@/src/features/pricing/domain/errors/payment-checkout.error";
import { useAppToast } from "@/src/shared/components/AppToast";
import {
  getApiErrorCode,
  getApiErrorMessage,
} from "@/src/shared/infrastructure/adapters/http-client";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";

export function PricingScreen() {
  const { plans, isLoading, isError, error, refetch } = usePlans();
  const { checkout, isProcessing, processingPlanCode } = useCheckout();
  const appToast = useAppToast();
  const [selectedPlanCode, setSelectedPlanCode] = useState<string | null>(null);
  const selectedPlan = plans.find((plan) => plan.code === selectedPlanCode);

  const handleChoosePlan = async (plan: PlanDto) => {
    if (isProcessing || !plan.isPurchasable) return;

    setSelectedPlanCode(plan.code);

    try {
      const { outcome } = await checkout(plan);
      setSelectedPlanCode(null);

      if (outcome === "processing") {
        appToast.showInfo(
          "Pago en proceso",
          "Confirmaremos tu plan en unos momentos.",
        );
      } else {
        appToast.showSuccess(
          "Pago completado",
          `Tu plan ${plan.name} está activo.`,
        );
      }
    } catch (err) {
      if (err instanceof PaymentCanceledError) {
        appToast.showInfo("Pago cancelado", "No se realizó ningún cargo.");
        return;
      }

      const errorCode = getApiErrorCode(err);

      if (errorCode === "ACTIVE_SUBSCRIPTION_EXISTS") {
        setSelectedPlanCode(null);
        appToast.showWarning(
          "Ya tienes un plan activo",
          getApiErrorMessage(err, "No es necesario realizar otro pago."),
        );
        return;
      }

      if (errorCode === "PAYMENT_REVIEW_IN_PROGRESS") {
        appToast.showWarning(
          "Pago en revisión",
          getApiErrorMessage(
            err,
            "Tu pago está pendiente de revisión manual.",
          ),
        );
        return;
      }

      appToast.showError(
        "No se pudo completar el pago",
        getApiErrorMessage(err, "Intenta de nuevo."),
      );
    }
  };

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
        onChoosePlan={(plan: PlanDto) => void handleChoosePlan(plan)}
        isProcessing={isProcessing}
        processingPlanCode={processingPlanCode}
        footer={
          selectedPlan ? (
            <Text className="px-4 text-center text-xs leading-4 text-slate-500">
              {isProcessing && processingPlanCode === selectedPlan.code
                ? `Procesando el pago del plan ${selectedPlan.name}...`
                : `Seleccionaste el plan ${selectedPlan.name}.`}
            </Text>
          ) : null
        }
      />
    </View>
  );
}

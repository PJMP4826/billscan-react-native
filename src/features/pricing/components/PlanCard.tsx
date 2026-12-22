import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { PlanFeatureList } from "@/src/features/pricing/components/PlanFeatureList";
import type { PlanDto } from "@/src/features/pricing/application/dtos/plan.dto";
import { formatCurrency } from "@/src/utils/currency-formatter";
import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

interface PlanCardProps {
  plan: PlanDto;
  isRecommended: boolean;
  isSelected: boolean;
  onChoose: (plan: PlanDto) => void;
  isProcessing?: boolean;
  isDisabled?: boolean;
  compact?: boolean;
}

export function PlanCard({
  plan,
  isRecommended,
  isSelected,
  onChoose,
  isProcessing = false,
  isDisabled = false,
  compact = false,
}: PlanCardProps) {
  const priceLabel = plan.price
    ? formatCurrency(plan.price.amount, plan.price.currency.toUpperCase())
    : "Gratis";
  const periodicityLabel =
    plan.periodicity === "MONTHLY" ? "/ mes MXN" : "para siempre";

  return (
    <View className="min-w-0 grow">
      {isRecommended ? (
        <View className="absolute left-0 right-0 top-0 z-10 items-center">
          <View className="flex-row items-center gap-1 rounded-full bg-[#1E40AF] px-3 py-1">
            <Ionicons name="star" size={11} color="#FACC15" />
            <Text className="text-[10px] font-bold text-white">RECOMENDADO</Text>
          </View>
        </View>
      ) : null}
      {/* border-2 en todas: un borde distinto desplaza el contenido */}
      <Card
        className={`mt-2 grow overflow-hidden rounded-2xl border-2 bg-white shadow-sm ${
          compact ? "p-3.5" : "p-4 sm:p-5"
        } ${
          isRecommended
            ? "border-[#1E40AF] shadow-blue-200/50"
            : "border-slate-200 shadow-slate-300/40"
        }`}>
        <View className={`grow ${compact ? "gap-2" : "gap-2.5"}`}>
          <View className={compact ? "min-h-[54px]" : "min-h-[62px]"}>
            <Heading
              numberOfLines={1}
              className={`${
                compact
                  ? "text-xl leading-6"
                  : "text-[22px] leading-7 sm:text-2xl sm:leading-8"
              } font-bold text-slate-900`}>
              {plan.name}
            </Heading>
            <Text
              numberOfLines={2}
              className={`mt-0.5 ${
                compact
                  ? "text-[10px] leading-[14px]"
                  : "text-[11px] leading-4"
              } text-slate-600`}>
              {plan.description}
            </Text>
          </View>

          <View
            className={`${
              compact ? "min-h-8" : "min-h-9"
            } flex-row flex-wrap items-baseline gap-1`}>
            <Text
              numberOfLines={1}
              className={`${
                compact ? "text-[26px] leading-8" : "text-[30px] leading-9"
              } font-bold text-slate-900`}>
              {priceLabel}
            </Text>
            <Text numberOfLines={1} className="text-[11px] text-slate-600">
              {periodicityLabel}
            </Text>
          </View>

          <View
            className={`${
              compact ? "min-h-5" : "min-h-6"
            } self-start flex-row items-center gap-1 rounded-full bg-[#3265D7] px-2.5 py-0.5`}>
            <Ionicons name="checkmark" size={12} color="#FFFFFF" />
            <Text
              numberOfLines={1}
              className="text-[10px] font-semibold text-white">
              {plan.periodicity === "MONTHLY"
                ? `${plan.invoicesLimit} FACTURAS AL MES`
                : `${plan.invoicesLimit} FACTURAS GRATIS`}
            </Text>
          </View>

          <Button
            isDisabled={!plan.isPurchasable || isDisabled}
            onPress={() => onChoose(plan)}
            className={`${
              compact ? "h-9" : "h-10"
            } rounded-lg bg-[#1E40AF] py-0 web:transition-colors data-[hover=true]:bg-[#2563EB] data-[active=true]:bg-[#1E3A8A] data-[disabled=true]:data-[hover=true]:bg-[#1E40AF]`}>
            <ButtonText
              numberOfLines={1}
              className={`${
                compact ? "text-[11px]" : "text-xs"
              } font-semibold text-white`}>
              {!plan.isPurchasable
                ? "No disponible"
                : isProcessing
                  ? "Procesando..."
                  : isSelected
                    ? "Plan seleccionado"
                    : `Elegir ${plan.name}`}
            </ButtonText>
          </Button>

          <Text
            className={`${
              compact ? "text-[11px]" : "text-xs"
            } font-semibold text-slate-800`}>
            Incluye:
          </Text>

          <PlanFeatureList
            features={plan.features}
            invoicesLimit={plan.invoicesLimit}
            periodicity={plan.periodicity}
            compact={compact}
          />
        </View>
      </Card>
    </View>
  );
}

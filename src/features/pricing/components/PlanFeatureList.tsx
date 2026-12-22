import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

interface PlanFeatureListProps {
  features: string[];
  invoicesLimit: number;
  periodicity: "LIFETIME" | "MONTHLY";
  compact?: boolean;
}

export function PlanFeatureList({
  features,
  invoicesLimit,
  periodicity,
  compact = false,
}: PlanFeatureListProps) {
  const invoiceLimitFeature =
    periodicity === "MONTHLY"
      ? `${invoicesLimit} ${invoicesLimit === 1 ? "factura" : "facturas"} al mes`
      : null;
  const allFeatures = invoiceLimitFeature
    ? [features[0], invoiceLimitFeature, ...features.slice(1)]
    : features;

  return (
    <View className={`grow justify-between ${compact ? "gap-1" : "gap-1.5"}`}>
      {allFeatures.map((feature, index) => (
        <View key={`${index}-${feature}`} className="flex-row items-start gap-1.5">
          <Ionicons
            name="checkmark-circle-outline"
            size={compact ? 12 : 14}
            color="#334155"
            style={{ marginTop: compact ? 1 : 1 }}
          />
          <Text
            className={`min-w-0 flex-1 ${
              compact
                ? "text-[10px] leading-[14px]"
                : "text-[11px] leading-[15px]"
            } text-slate-700`}>
            {feature}
          </Text>
        </View>
      ))}
    </View>
  );
}

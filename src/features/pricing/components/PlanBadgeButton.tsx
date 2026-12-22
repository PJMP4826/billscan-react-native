import { Text } from "@/components/ui/text";
import { useSubscription } from "@/src/features/pricing/application/useSubscription";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Pressable } from "react-native";

export function PlanBadgeButton() {
  const router = useRouter();
  const pathname = usePathname();
  const { subscription, isLoading, isError, hasActivePaidPlan } =
    useSubscription();

  if (isLoading || isError || !subscription) {
    return null;
  }

  if (hasActivePaidPlan && subscription.plan) {
    const handlePress = () => {
      if (pathname === "/subscription") return;
      router.push("/subscription");
    };

    return (
      <Pressable
        onPress={handlePress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Plan actual: ${subscription.plan.name}. Ver mi suscripción`}
        className="max-w-[150px] flex-row items-center gap-1.5 rounded-full border border-white/50 bg-white/15 px-3 py-1.5 active:bg-white/25">
        <MaterialCommunityIcons name="crown" size={13} color="#FBBF24" />
        <Text
          numberOfLines={1}
          className="min-w-0 shrink text-xs font-semibold text-white">
          {subscription.plan.name}
        </Text>
        <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => router.push("/pricing")}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Mejorar plan"
      className="flex-row items-center gap-1.5 rounded-full bg-white px-3 py-1.5 active:bg-slate-100">
      <Ionicons name="sparkles" size={14} color="#1E40AF" />
      <Text className="text-xs font-semibold text-[#1E40AF]">
        Mejorar plan
      </Text>
    </Pressable>
  );
}

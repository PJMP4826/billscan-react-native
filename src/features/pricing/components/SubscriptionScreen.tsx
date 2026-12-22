import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { useSubscription } from "@/src/features/pricing/application/useSubscription";
import { useRouter } from "expo-router";
import { ActivityIndicator, ScrollView, View } from "react-native";

const formatPeriodDate = (value: string | null): string => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
};

const formatPeriodicity = (periodicity: string | undefined): string => {
  if (periodicity === "MONTHLY") return "Plan mensual";
  if (periodicity === "LIFETIME") return "Plan de por vida";
  return periodicity ?? "";
};

const formatStatus = (status: string): string => {
  const normalized = status.toUpperCase();
  if (normalized === "ACTIVE") return "Activa";
  if (normalized === "EXPIRED") return "Vencida";
  return status;
};

export function SubscriptionScreen() {
  const router = useRouter();
  const {
    subscription,
    isLoading,
    isError,
    error,
    refetch,
    hasActivePaidPlan,
  } = useSubscription();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center gap-3 py-6">
        <ActivityIndicator color="#1E40AF" />
        <Text className="text-center text-sm text-slate-500">
          Consultando tu suscripción...
        </Text>
      </View>
    );
  }

  if (isError || !subscription) {
    return (
      <View className="flex-1 items-center justify-center gap-3 py-6">
        <Text className="max-w-md text-center text-sm text-rose-600">
          {error instanceof Error && error.message
            ? error.message
            : "No fue posible cargar tu suscripción."}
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

  const usage = subscription.invoicesPerPeriod;
  const usagePercent =
    usage && usage.limit > 0
      ? Math.min(100, Math.round((usage.used / usage.limit) * 100))
      : 0;
  const isActive = subscription.status.toUpperCase() === "ACTIVE";

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingBottom: 24, gap: 16 }}>
      <View className="rounded-2xl bg-white p-5 shadow-sm">
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Plan actual
            </Text>
            <Heading className="mt-1 text-2xl font-bold text-slate-900">
              {subscription.plan?.name ?? "Sin plan activo"}
            </Heading>
            {subscription.plan ? (
              <Text className="mt-1 text-sm text-slate-600">
                {formatPeriodicity(subscription.plan.periodicity)}
              </Text>
            ) : null}
          </View>
          <View
            className={`rounded-full px-3 py-1 ${
              isActive ? "bg-emerald-100" : "bg-amber-100"
            }`}>
            <Text
              className={`text-xs font-semibold ${
                isActive ? "text-emerald-700" : "text-amber-700"
              }`}>
              {formatStatus(subscription.status)}
            </Text>
          </View>
        </View>

        <View className="mt-5 gap-2 border-t border-slate-100 pt-4">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-sm text-slate-500">
              Inicio del periodo
            </Text>
            <Text className="text-sm font-medium text-slate-800">
              {formatPeriodDate(subscription.currentPeriodStart)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-sm text-slate-500">Fin del periodo</Text>
            <Text className="text-sm font-medium text-slate-800">
              {formatPeriodDate(subscription.currentPeriodEnd)}
            </Text>
          </View>
        </View>
      </View>

      <View className="rounded-2xl bg-white p-5 shadow-sm">
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Consumo
        </Text>
        <Heading className="mt-1 text-lg font-bold text-slate-900">
          Facturas en el periodo
        </Heading>

        {usage ? (
          <>
            <View className="mt-4 flex-row items-end justify-between gap-3">
              <Text className="text-2xl font-bold text-slate-900">
                {usage.used}
                <Text className="text-base font-normal text-slate-500">
                  {" "}
                  / {usage.limit}
                </Text>
              </Text>
              <Text className="text-sm text-slate-600">
                {usage.remaining} disponibles
              </Text>
            </View>
            <View className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <View
                className="h-full rounded-full bg-[#1E40AF]"
                style={{ width: `${usagePercent}%` }}
              />
            </View>
            <Text className="mt-2 text-xs text-slate-500">
              Has usado {usagePercent}% de tu límite del periodo.
            </Text>
          </>
        ) : (
          <Text className="mt-3 text-sm text-slate-600">
            No hay información de consumo disponible para el periodo actual.
          </Text>
        )}
      </View>

      {!hasActivePaidPlan ? (
        <Button
          onPress={() => router.push("/pricing")}
          className="h-auto w-full rounded-2xl bg-[#1E40AF] px-4 py-3">
          <ButtonText className="text-sm font-semibold text-white">
            Mejorar plan
          </ButtonText>
        </Button>
      ) : null}
    </ScrollView>
  );
}

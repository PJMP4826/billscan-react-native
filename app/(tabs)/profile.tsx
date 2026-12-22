import { Button, ButtonText } from "@/components/ui/button";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { ScreenContainer } from "@/src/shared/components/ScreenContainer";
import { FiscalProfileScreen } from "@/src/features/fiscal-info/components/FiscalProfileScreen";

export default function ProfileScreen() {
  const router = useRouter();

  return (
    <ScreenContainer title="Perfil" showBackButton={false}>
      <View className="flex-1 gap-3">
        <Button
          onPress={() => router.push("/pricing")}
          className="h-auto w-full flex-row items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3">
          <Ionicons name="pricetags-outline" size={18} color="#1E40AF" />
          <ButtonText className="text-sm font-semibold text-[#1E40AF]">
            Ver planes de facturación
          </ButtonText>
        </Button>
        <View className="flex-1">
          <FiscalProfileScreen />
        </View>
      </View>
    </ScreenContainer>
  );
}

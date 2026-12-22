import AccountAvatar from "@/src/shared/components/AccountAvatar";
import { useFiscalInfoQuery } from "@/src/features/fiscal-info/infrastructure/repositories/fiscal-info.repository";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Heading } from "./ui/heading";
import { useUser } from "@clerk/expo";
import { Pressable, Platform } from "react-native";
import { useState } from "react";
import { ProfileDrawer } from "@/src/features/auth/components/ProfileDrawer";
import { PlanBadgeButton } from "@/src/features/pricing/components/PlanBadgeButton";

export const AppHeader = () => {
  const { data: fiscalInfo } = useFiscalInfoQuery();
  const accountName = fiscalInfo?.razon_social ?? "Usuario";
  const { user, isLoaded, isSignedIn } = useUser();
  const photoUrl = isLoaded && isSignedIn ? user.imageUrl : null;
  const [showProfile, setShowProfile] = useState(false);

  const insets = useSafeAreaInsets();

  return (
    <View style={{ paddingTop: insets.top, backgroundColor: "#1E40AF" }}>
      {/* Contenedor interno con altura fija (h-14 = 56px) sin paddings extraños */}
      <View className="flex-row items-center justify-between w-full h-14 px-4">
        {/* Columna Izquierda */}
        <View className="flex-1 items-start justify-center">
          <Pressable onPress={() => setShowProfile(true)}>
            <AccountAvatar name={accountName} src={photoUrl} />
          </Pressable>
        </View>

        {/* Título Central */}

        {/* <Text className="text-white text-2xl font-normal tracking-tight text-center px-4">
            BillScan
          </Text> */}

        <Heading
          className={`text-white text-[22px] ${
            Platform.OS === "web" ? "font-bold" : "font-normal"
          } text-center px-5`}>
          BillScan
        </Heading>

        {/* Columna Derecha */}
        <View className="flex-1 items-end justify-center">
          <PlanBadgeButton />
        </View>
      </View>
      <ProfileDrawer
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
      />
    </View>
  );
};

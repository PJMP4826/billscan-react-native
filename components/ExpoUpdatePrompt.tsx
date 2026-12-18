import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppUpdate } from "@/src/shared/hooks/useAppUpdate";

export function ExpoUpdatePrompt() {
  const insets = useSafeAreaInsets();
  const { isUpdatePending, isRestarting, isApplying, applyUpdate } =
    useAppUpdate();

  if (!isUpdatePending) {
    return null;
  }

  const isApplyingUpdate = isRestarting || isApplying;

  const handleUpdate = () => {
    if (isApplyingUpdate) return;
    void applyUpdate();
  };

  return (
    <View
      style={[styles.container, { top: insets.top + 8 }]}
      pointerEvents="box-none">
      <View style={styles.banner}>
        <Text style={styles.message}>
          Hay una nueva versión de BillScan disponible. {"  "}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isApplyingUpdate }}
          disabled={isApplyingUpdate}
          onPress={handleUpdate}
          style={[styles.button, isApplyingUpdate && styles.buttonDisabled]}>
          <Text style={styles.buttonText}>
            {isApplyingUpdate ? "Actualizando...   " : "Actualizar   "}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    right: 16,
    left: 16,
    zIndex: 9999,
  },
  banner: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    width: "100%",
    maxWidth: 520,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "#0c356a",
    shadowColor: "#000000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  message: {
    flex: 1,
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "500",
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#ffffff",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#0c356a",
    fontSize: 14,
    fontWeight: "700",
  },
});

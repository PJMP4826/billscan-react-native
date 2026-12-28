import { useCaptureContext } from "@/src/features/capture/context/CaptureContext";
import { CaptureWebSource } from "@/src/features/capture/domain/enums/capture-web-source.enum";
import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

export function WebCaptureModal() {
  const { webModalVisible, setWebModalVisible, captureFromWeb } =
    useCaptureContext();

  const onClose = () => {
    setWebModalVisible(false);
  };

  return (
    <Modal
      visible={webModalVisible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Agregar recibo</Text>
          <Text style={styles.sheetSubtitle}>
            ¿Cómo deseas agregar la imagen?
          </Text>
          <Pressable
            style={styles.option}
            onPress={() => void captureFromWeb(CaptureWebSource.CAMERA)}>
            <Ionicons name="camera-outline" size={28} color="#3b42e4" />
            <View style={styles.optionText}>
              <Text style={styles.optionLabel}>Usar cámara</Text>
              <Text style={styles.optionHint}>Tomar una foto ahora mismo</Text>
            </View>
          </Pressable>
          <Pressable
            style={styles.option}
            onPress={() => void captureFromWeb(CaptureWebSource.LIBRARY)}>
            <Ionicons name="image-outline" size={28} color="#3b42e4" />
            <View style={styles.optionText}>
              <Text style={styles.optionLabel}>Seleccionar de la galería</Text>
              <Text style={styles.optionHint}>Elegir una imagen existente</Text>
            </View>
          </Pressable>
          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  sheet: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 16,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: "#1a1a2e" },
  sheetSubtitle: { fontSize: 14, color: "#8e8e93", marginTop: -8 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#f5f5f7",
    gap: 14,
  },
  optionText: { flex: 1 },
  optionLabel: { fontSize: 15, fontWeight: "600", color: "#1a1a2e" },
  optionHint: { fontSize: 13, color: "#8e8e93", marginTop: 2 },
  cancelBtn: { paddingVertical: 8 },
  cancelText: { color: "#8e8e93", fontSize: 14, textAlign: "center" },
});

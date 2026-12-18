import { Button, ButtonText } from "@/components/ui/button";
import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Platform } from "react-native";

interface ReceiptImageActionsProps {
  /** URL de la imagen del ticket. Habilita el botón de descarga/compartición. */
  fileUrl?: string | null;
  /** En web descarga la imagen; en nativo abre el menú para compartirla. */
  onPressDownload?: () => void;
  /** Indica que la imagen se está descargando/compartiendo. */
  isDownloading?: boolean;
}

/**
 * Botón de acción para descargar la imagen del ticket (web) o compartirla
 * (mobile).
 */
export function ReceiptImageActions({
  fileUrl,
  onPressDownload,
  isDownloading = false,
}: ReceiptImageActionsProps) {
  const isWeb = Platform.OS === "web";

  return (
    <Button
      variant="outline"
      onPress={onPressDownload}
      disabled={!fileUrl?.trim() || isDownloading}
      className="h-auto w-full flex-row items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3">
      {isDownloading ? (
        <ActivityIndicator size="small" color="#1E40AF" />
      ) : (
        <Ionicons
          name={isWeb ? "download-outline" : "share-outline"}
          size={17}
          color="#1E40AF"
        />
      )}
      <ButtonText className="text-sm font-semibold text-[#1E40AF]">
        {isDownloading
          ? "Preparando..."
          : isWeb
            ? "Descargar ticket"
            : "Compartir ticket"}
      </ButtonText>
    </Button>
  );
}

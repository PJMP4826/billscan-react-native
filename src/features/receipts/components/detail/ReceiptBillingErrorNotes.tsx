import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

interface ReceiptBillingErrorNotes {
  /** Notas del comprobante. `null` → el componente no renderiza nada. */
  notes: string | null;
  merchantName: string;
}

/**
 * Recuadro de error con las notas del comprobante.
 * Retorna `null` cuando no hay notas para no dejar espacio en blanco.
 */
export function ReceiptBillingErrorNotes({
  notes,
  merchantName,
}: ReceiptBillingErrorNotes) {
  if (!notes) {
    return null;
  }

  return (
    <View className="w-full flex-row items-start gap-3 rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] p-4">
      <View className="h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FECDD3]">
        <Ionicons name="alert-circle-outline" size={14} color="#E11D48" />
      </View>

      <HStack className="min-w-0 flex-1 flex-col">
        <Text className="text-xs font-semibold uppercase tracking-wide text-[#E11D48]">
          Detalle de error de facturación
        </Text>
        <Text className="mt-1 text-xs font-normal leading-5 text-[#9F1239]">
          Respuesta de{" "}
          <Text className="font-semibold text-[#881337]">{merchantName}</Text>
          {":\n"}
          {notes}
        </Text>
      </HStack>
    </View>
  );
}

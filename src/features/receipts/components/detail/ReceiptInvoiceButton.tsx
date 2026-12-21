import { Button, ButtonText } from "@/components/ui/button";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

interface ReceiptInvoiceButtonProps {
  receiptUuid: string;
}

export function ReceiptInvoiceButton({
  receiptUuid,
}: ReceiptInvoiceButtonProps) {
  const router = useRouter();

  return (
    <Button
      onPress={() =>
        router.push({
          pathname: "/(tabs)/invoices/[id]",
          params: { id: receiptUuid },
        })
      }
      className="h-auto w-full flex-row items-center justify-center gap-2 rounded-2xl bg-[#1E40AF] px-4 py-3 data-[hover=true]:bg-[#1D4ED8]">
      <Ionicons name="document-text-outline" size={17} color="#ffffff" />
      <ButtonText className="text-sm font-semibold text-white">
        Ver factura
      </ButtonText>
    </Button>
  );
}

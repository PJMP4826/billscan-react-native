import type { ReactNode } from "react";
import { WebPaymentElementModal } from "@/src/features/pricing/components/WebPaymentElementModal";

interface StripePaymentProviderProps {
  children: ReactNode;
}

export function StripePaymentProvider({
  children,
}: StripePaymentProviderProps) {
  return (
    <>
      {children}
      <WebPaymentElementModal />
    </>
  );
}

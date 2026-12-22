import { handleURLCallback, StripeProvider } from "@stripe/stripe-react-native";
import { useEffect, type ReactNode } from "react";
import { Linking, Platform } from "react-native";
import { STRIPE_URL_SCHEME } from "@/src/features/pricing/infrastructure/constants/stripe.constants";
import { ENV } from "@/src/shared/constants/env";

interface StripePaymentProviderProps {
  children: ReactNode;
}

export function StripePaymentProvider({
  children,
}: StripePaymentProviderProps) {
  const publishableKey = ENV.STRIPE_PUBLISHABLE_KEY;

  useEffect(() => {
    if (!publishableKey || Platform.OS !== "ios") return;

    const handleUrl = async (url: string | null) => {
      if (url) {
        await handleURLCallback(url);
      }
    };

    void Linking.getInitialURL().then(handleUrl);
    const subscription = Linking.addEventListener("url", (event) => {
      void handleUrl(event.url);
    });

    return () => subscription.remove();
  }, [publishableKey]);

  if (!publishableKey) {
    return <>{children}</>;
  }

  return (
    <StripeProvider
      publishableKey={publishableKey}
      urlScheme={STRIPE_URL_SCHEME}>
      {children}
    </StripeProvider>
  );
}

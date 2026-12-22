import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { ENV } from "@/src/shared/constants/env";

const stripePromises = new Map<string, Promise<Stripe | null>>();

export const getStripePromise = (): Promise<Stripe | null> => {
  const publishableKey = ENV.STRIPE_PUBLISHABLE_KEY;

  if (!publishableKey) {
    return Promise.resolve(null);
  }

  let promise = stripePromises.get(publishableKey);

  if (!promise) {
    promise = loadStripe(publishableKey);
    stripePromises.set(publishableKey, promise);
  }

  return promise;
};

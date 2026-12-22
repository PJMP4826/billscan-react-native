export const ENV = {
  API_URL: process.env.EXPO_PUBLIC_API_URL!,
  USE_MOCKS: process.env.EXPO_PUBLIC_USE_MOCKS === "true",
  STRIPE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
} as const
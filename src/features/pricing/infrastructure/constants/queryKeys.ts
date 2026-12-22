export const queryKeys = {
  plans: {
    list: () => ["pricing", "plans"] as const,
  },
  subscription: {
    detail: () => ["pricing", "subscription"] as const,
  },
} as const;

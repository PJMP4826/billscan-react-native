export const queryKeys = {
  plans: {
    list: () => ["pricing", "plans"] as const,
  },
} as const;

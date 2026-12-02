export interface AuthSnapshot {
  signedIn: boolean;
  userId: string | null;
  savedAt: number;
}

const STORAGE_KEY = "billscan.authSnapshot.v1";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export const saveAuthSnapshot = (
  snapshot: Omit<AuthSnapshot, "savedAt">,
): void => {
  if (typeof window === "undefined") return;

  try {
    const value: AuthSnapshot = { ...snapshot, savedAt: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    return;
  }
};

export const readAuthSnapshot = (): AuthSnapshot | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<AuthSnapshot> | null;
    if (
      !parsed ||
      typeof parsed.signedIn !== "boolean" ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }

    if (Date.now() - parsed.savedAt > MAX_AGE_MS) return null;

    return {
      signedIn: parsed.signedIn,
      userId: typeof parsed.userId === "string" ? parsed.userId : null,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
};

export const clearAuthSnapshot = (): void => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
};

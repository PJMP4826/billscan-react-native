export interface AuthSnapshot {
  signedIn: boolean;
  userId: string | null;
  savedAt: number;
}

export const saveAuthSnapshot = (
  _snapshot: Omit<AuthSnapshot, "savedAt">,
): void => {};

export const readAuthSnapshot = (): AuthSnapshot | null => null;

export const clearAuthSnapshot = (): void => {};

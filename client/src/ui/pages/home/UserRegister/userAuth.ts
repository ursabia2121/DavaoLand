export type AuthUser = {
  id: number | string;
  firstname: string;
  lastname: string;
  email: string;
  /** Mirrors `user.OwnersContact` (phone). */
  contact?: string;
  typeClient?: string;
  sourceTable?: string;
};

const USER_STORAGE_KEY = "restate_user_auth";
const USER_AUTH_CHANGED_EVENT = "restate-user-auth-changed";

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (!parsed.email || !parsed.firstname || !parsed.lastname) return null;
    return {
      id: parsed.id ?? "",
      firstname: String(parsed.firstname),
      lastname: String(parsed.lastname),
      email: String(parsed.email),
      contact: parsed.contact != null && String(parsed.contact).trim() !== "" ? String(parsed.contact).trim() : undefined,
      typeClient: parsed.typeClient ? String(parsed.typeClient) : undefined,
      sourceTable: parsed.sourceTable ? String(parsed.sourceTable) : undefined,
    };
  } catch {
    return null;
  }
}

export function storeUser(user: AuthUser): void {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(USER_AUTH_CHANGED_EVENT));
}

export function clearUser(): void {
  localStorage.removeItem(USER_STORAGE_KEY);
  window.dispatchEvent(new Event(USER_AUTH_CHANGED_EVENT));
}

export function getUserAuthChangedEventName(): string {
  return USER_AUTH_CHANGED_EVENT;
}

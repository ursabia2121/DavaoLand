export type AdminUser = {
  id: number | string;
  name: string;
  lastname: string;
  email: string;
};

const ADMIN_STORAGE_KEY = "restate_admin_user";

export function getStoredAdmin(): AdminUser | null {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<AdminUser>;
    if (!parsed.name || !parsed.lastname || !parsed.email) {
      return null;
    }

    return {
      id: parsed.id ?? "",
      name: String(parsed.name),
      lastname: String(parsed.lastname),
      email: String(parsed.email),
    };
  } catch {
    return null;
  }
}

export function storeAdmin(admin: AdminUser): void {
  localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(admin));
}

export function clearStoredAdmin(): void {
  localStorage.removeItem(ADMIN_STORAGE_KEY);
}

export function getAdminInitials(admin: Pick<AdminUser, "name" | "lastname">): string {
  const first = admin.name.trim().charAt(0);
  const last = admin.lastname.trim().charAt(0);
  return `${first}${last}`.toUpperCase();
}

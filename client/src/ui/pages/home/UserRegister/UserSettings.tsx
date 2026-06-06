import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getStoredUser, getUserAuthChangedEventName, storeUser, type AuthUser } from "./userAuth";
import { UserVerificationPanel } from "./UserVerificationPanel";
import {
  VERIFIED_FIELD_WARNING,
  type FieldLocks,
  type VerificationStatus,
} from "./verificationEndpoints";

type SettingsUser = AuthUser & {
  contact: string;
  canEditName: boolean;
  remainingDays: number;
  nextAllowedAt?: string | null;
};

function contactToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

type SettingsResponse = {
  success?: boolean;
  message?: string;
  user?: SettingsUser;
  remainingDays?: number;
  nextAllowedAt?: string | null;
  verification?: VerificationStatus;
  verificationSchemaReady?: boolean;
  verificationSetupMessage?: string | null;
  fieldLocks?: FieldLocks;
};

function getSettingsEndpoint(): string {
  const fromEnv = import.meta.env.VITE_USER_SETTINGS_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  return "http://localhost/restate/client/src/ui/pages/home/UserRegister/api/user_settings.php";
}

function getProfileUpdateEndpoint(): string {
  const fromEnv = import.meta.env.VITE_USER_PROFILE_UPDATE_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  return "http://localhost/restate/client/src/ui/pages/home/UserRegister/api/user_update_profile.php";
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0 text-emerald-600" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
      <LockIcon />
      Verified
    </span>
  );
}

export function UserSettings() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredUser());
  const [settingsUser, setSettingsUser] = useState<SettingsUser | null>(null);
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [contact, setContact] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isError, setIsError] = useState(false);
  const [message, setMessage] = useState("");
  const [verification, setVerification] = useState<VerificationStatus | null>(null);
  const [verificationSchemaReady, setVerificationSchemaReady] = useState(true);
  const [verificationSetupMessage, setVerificationSetupMessage] = useState<string | null>(null);
  const [fieldLocks, setFieldLocks] = useState<FieldLocks>({
    emailLocked: false,
    firstNameLocked: false,
    lastNameLocked: false,
    contactLocked: false,
  });
  const [settingsReloadKey, setSettingsReloadKey] = useState(0);
  const [lockWarning, setLockWarning] = useState("");

  const changeState = useMemo(() => {
    if (!settingsUser) {
      return { nameChanged: false, contactChanged: false, canSubmit: false };
    }

    const nextFirst = firstname.trim();
    const nextLast = lastname.trim();
    const nextContact = contactToString(contact);
    const nameChanged = nextFirst !== settingsUser.firstname || nextLast !== settingsUser.lastname;
    const contactChanged = nextContact !== settingsUser.contact;
    const hasAnyChange = nameChanged || contactChanged;
    const hasRequiredValues = nextFirst !== "" && nextLast !== "" && nextContact !== "";
    const nameEditable =
      (!fieldLocks.firstNameLocked || nextFirst === settingsUser.firstname) &&
      (!fieldLocks.lastNameLocked || nextLast === settingsUser.lastname) &&
      (!nameChanged || settingsUser.canEditName);
    const contactEditable = !fieldLocks.contactLocked || !contactChanged;
    const canSubmit = hasAnyChange && hasRequiredValues && nameEditable && contactEditable;

    return { nameChanged, contactChanged, canSubmit };
  }, [firstname, lastname, contact, settingsUser, fieldLocks]);

  useEffect(() => {
    const syncUser = () => setAuthUser(getStoredUser());
    const authEventName = getUserAuthChangedEventName();
    window.addEventListener("storage", syncUser);
    window.addEventListener(authEventName, syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener(authEventName, syncUser);
    };
  }, []);

  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;

    const loadSettings = async () => {
      setIsLoading(true);
      setMessage("");
      setLockWarning("");
      try {
        const response = await fetch(getSettingsEndpoint(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: authUser.id,
            email: authUser.email,
            sourceTable: authUser.sourceTable ?? "user",
          }),
        });
        const raw = await response.text();
        let data: SettingsResponse;
        try {
          data = JSON.parse(raw) as SettingsResponse;
        } catch {
          if (!cancelled) {
            setIsError(true);
            setMessage("Settings server returned an invalid response.");
          }
          return;
        }

        if (cancelled) return;
        if (!response.ok || !data.success || !data.user) {
          setIsError(true);
          setMessage(data.message ?? "Unable to load settings.");
          return;
        }

        setIsError(false);
        const loaded = {
          ...data.user,
          contact: contactToString(data.user.contact),
        };
        setSettingsUser(loaded);
        setFirstname(data.user.firstname);
        setLastname(data.user.lastname);
        setContact(contactToString(data.user.contact));
        setVerification(data.verification ?? null);
        setVerificationSchemaReady(data.verificationSchemaReady !== false);
        setVerificationSetupMessage(data.verificationSetupMessage ?? null);
        if (data.fieldLocks) {
          setFieldLocks(data.fieldLocks);
        }
      } catch {
        if (!cancelled) {
          setIsError(true);
          setMessage("Unable to connect to settings server.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadSettings();
    return () => {
      cancelled = true;
    };
  }, [authUser?.id, authUser?.email, authUser?.sourceTable, settingsReloadKey]);

  function reloadSettings() {
    setSettingsReloadKey((k) => k + 1);
    setIsEditing(false);
  }

  function handleEditClick() {
    setLockWarning("");
    setIsEditing(true);
  }

  function handleLockedFieldFocus(field: keyof FieldLocks) {
    if (!fieldLocks[field]) return;
    setLockWarning(VERIFIED_FIELD_WARNING);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settingsUser || !changeState.canSubmit) {
      setIsError(true);
      if (!settingsUser) {
        setMessage("Unable to save because user settings are not loaded yet.");
      } else if (fieldLocks.contactLocked && changeState.contactChanged) {
        setLockWarning(VERIFIED_FIELD_WARNING);
      } else if (
        (fieldLocks.firstNameLocked || fieldLocks.lastNameLocked) &&
        changeState.nameChanged
      ) {
        setLockWarning(VERIFIED_FIELD_WARNING);
      } else if (changeState.nameChanged && !settingsUser.canEditName) {
        setMessage(`You can update your name again in ${settingsUser.remainingDays} day${settingsUser.remainingDays === 1 ? "" : "s"}.`);
      } else {
        setMessage("No valid profile changes to save.");
      }
      return;
    }

    setIsSaving(true);
    setMessage("");
    setLockWarning("");
    try {
      const response = await fetch(getProfileUpdateEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: settingsUser.id,
          email: settingsUser.email,
          sourceTable: settingsUser.sourceTable,
          firstname: firstname.trim(),
          lastname: lastname.trim(),
          contact: contactToString(contact),
        }),
      });

      const raw = await response.text();
      let data: SettingsResponse;
      try {
        data = JSON.parse(raw) as SettingsResponse;
      } catch {
        setIsError(true);
        setMessage("Update server returned an invalid response.");
        return;
      }

      if (!response.ok || !data.success || !data.user) {
        setIsError(true);
        if (response.status === 403) {
          setLockWarning(data.message ?? VERIFIED_FIELD_WARNING);
        } else {
          const fallbackCooldownMessage =
            typeof data.remainingDays === "number" && data.remainingDays > 0
              ? `You can update your name again in ${data.remainingDays} day${data.remainingDays === 1 ? "" : "s"}.`
              : "Profile update failed.";
          setMessage(data.message ?? fallbackCooldownMessage);
        }
        return;
      }

      setIsError(false);
      setMessage(data.message ?? "Profile updated.");
      const updated = {
        ...data.user,
        contact: contactToString(data.user.contact),
      };
      setSettingsUser(updated);
      setFirstname(data.user.firstname);
      setLastname(data.user.lastname);
      setContact(contactToString(data.user.contact));
      setIsEditing(false);
      storeUser({
        id: data.user.id,
        firstname: data.user.firstname,
        lastname: data.user.lastname,
        email: data.user.email,
        contact: contactToString(data.user.contact),
        sourceTable: data.user.sourceTable,
      });
      reloadSettings();
    } catch {
      setIsError(true);
      setMessage("Unable to connect to update server.");
    } finally {
      setIsSaving(false);
    }
  }

  const showVerification = authUser?.sourceTable === "user" || authUser?.sourceTable === undefined;

  return (
    <section className="min-h-dvh bg-slate-50 px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Account</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Settings</h1>
          <p className="mt-1 text-sm text-slate-600">Manage your verification status and account information.</p>
        </div>

        {!authUser ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
            No active user session found. Please{" "}
            <Link to="/user/login" className="font-semibold underline">
              log in
            </Link>
            .
          </div>
        ) : (
          <>
            {showVerification ? (
              <UserVerificationPanel
                authUser={{ ...authUser, sourceTable: authUser.sourceTable ?? "user" }}
                verification={verification}
                schemaReady={verificationSchemaReady}
                setupMessage={verificationSetupMessage}
                settingsLoading={isLoading}
                onReload={reloadSettings}
              />
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-lg font-bold text-slate-900">Account Information</h2>
              <p className="mt-1 text-sm text-slate-600">Verified fields are locked and cannot be edited.</p>

              {isLoading ? (
                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  Loading account settings…
                </div>
              ) : settingsUser ? (
                <form onSubmit={handleSave} className="mt-6 grid gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="settings-firstname" className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
                        First name
                        {fieldLocks.firstNameLocked ? <VerifiedBadge /> : null}
                      </label>
                      <div className="relative">
                        <input
                          id="settings-firstname"
                          type="text"
                          value={firstname}
                          onChange={(event) => setFirstname(event.target.value)}
                          onFocus={() => handleLockedFieldFocus("firstNameLocked")}
                          readOnly={fieldLocks.firstNameLocked}
                          disabled={!isEditing || fieldLocks.firstNameLocked || !settingsUser.canEditName}
                          className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 disabled:cursor-not-allowed disabled:bg-slate-100 read-only:bg-slate-50 read-only:text-slate-700"
                        />
                        {fieldLocks.firstNameLocked ? (
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                            <LockIcon />
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="settings-lastname" className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
                        Last name
                        {fieldLocks.lastNameLocked ? <VerifiedBadge /> : null}
                      </label>
                      <div className="relative">
                        <input
                          id="settings-lastname"
                          type="text"
                          value={lastname}
                          onChange={(event) => setLastname(event.target.value)}
                          onFocus={() => handleLockedFieldFocus("lastNameLocked")}
                          readOnly={fieldLocks.lastNameLocked}
                          disabled={!isEditing || fieldLocks.lastNameLocked || !settingsUser.canEditName}
                          className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 disabled:cursor-not-allowed disabled:bg-slate-100 read-only:bg-slate-50 read-only:text-slate-700"
                        />
                        {fieldLocks.lastNameLocked ? (
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                            <LockIcon />
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="settings-contact" className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
                      Phone number (OwnersContact)
                      {fieldLocks.contactLocked ? <VerifiedBadge /> : null}
                    </label>
                    <div className="relative">
                      <input
                        id="settings-contact"
                        type="tel"
                        value={contact}
                        onChange={(event) => setContact(event.target.value)}
                        onFocus={() => handleLockedFieldFocus("contactLocked")}
                        readOnly={fieldLocks.contactLocked}
                        disabled={!isEditing || fieldLocks.contactLocked}
                        className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 disabled:cursor-not-allowed disabled:bg-slate-100 read-only:bg-slate-50 read-only:text-slate-700"
                        inputMode="numeric"
                        autoComplete="tel"
                        minLength={7}
                        maxLength={32}
                      />
                      {fieldLocks.contactLocked ? (
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                          <LockIcon />
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
                      Email address
                      {fieldLocks.emailLocked ? <VerifiedBadge /> : null}
                    </label>
                    <div className="relative flex h-11 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700">
                      <span className="flex-1 truncate">{settingsUser.email}</span>
                      {fieldLocks.emailLocked ? <LockIcon /> : null}
                    </div>
                  </div>

                  {!settingsUser.canEditName && !fieldLocks.firstNameLocked ? (
                    <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      You can update your name again in {settingsUser.remainingDays} day
                      {settingsUser.remainingDays === 1 ? "" : "s"}.
                    </p>
                  ) : null}

                  {lockWarning ? (
                    <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      {lockWarning}
                    </p>
                  ) : null}

                  {message ? (
                    <p
                      className={`rounded-xl px-3 py-2 text-sm ${isError ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}
                    >
                      {message}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    {!isEditing ? (
                      <button
                        type="button"
                        onClick={handleEditClick}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                      >
                        Edit
                      </button>
                    ) : null}
                    {isEditing ? (
                      <>
                        <button
                          type="submit"
                          disabled={!changeState.canSubmit || isSaving}
                          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isSaving ? "Saving…" : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditing(false);
                            setLockWarning("");
                            setFirstname(settingsUser.firstname);
                            setLastname(settingsUser.lastname);
                            setContact(settingsUser.contact);
                          }}
                          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                      </>
                    ) : null}
                  </div>
                </form>
              ) : (
                <div className="mt-6 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700">
                  {message || "Unable to load settings."}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

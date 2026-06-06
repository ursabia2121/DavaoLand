import type { AuthUser } from "./userAuth";

const USER_REGISTER_API_BASE =
  "http://localhost/restate/client/src/ui/pages/home/UserRegister/api";

function userRegisterApiUrl(file: string): string {
  const fromEnv = import.meta.env.VITE_USER_REGISTER_API_BASE as string | undefined;
  if (fromEnv?.trim()) {
    return `${fromEnv.trim().replace(/\/$/, "")}/${file}`;
  }
  return `${USER_REGISTER_API_BASE}/${file}`;
}

export function getUserSettingsEndpoint(): string {
  const fromEnv = import.meta.env.VITE_USER_SETTINGS_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  return userRegisterApiUrl("user_settings.php");
}

export function getUploadValidIdEndpoint(): string {
  return userRegisterApiUrl("user_upload_valid_id.php");
}

export function getUploadSelfieIdEndpoint(): string {
  return userRegisterApiUrl("user_upload_selfie_id.php");
}

export function verificationDocumentUrl(type: "valid_id" | "selfie", userId: number): string {
  return userRegisterApiUrl(`user_verification_document.php?type=${type}&userId=${userId}`);
}

export function verificationAuthBody(user: AuthUser): VerificationAuthPayload {
  return {
    id: user.id,
    email: user.email,
    sourceTable: user.sourceTable ?? "user",
  };
}

export type VerificationStepStatus = "complete" | "pending" | "pending_review" | "rejected";

export type VerificationStep = {
  key: string;
  label: string;
  done: boolean;
  points: number;
  status: VerificationStepStatus;
};

export type FieldLocks = {
  emailLocked: boolean;
  firstNameLocked: boolean;
  lastNameLocked: boolean;
  contactLocked: boolean;
};

export type VerificationStatus = {
  score: number;
  maxScore: number;
  emailVerified: boolean;
  phoneVerified: boolean;
  validIdUploaded: boolean;
  selfieUploaded: boolean;
  validIdVerified?: boolean;
  selfieVerified?: boolean;
  documentsSubmitted?: boolean;
  awaitingAdminReview?: boolean;
  adminVerified: boolean;
  adminRejected: boolean;
  rejectReason?: string | null;
  submittedAt?: string | null;
  validIdUrl?: string | null;
  selfieUrl?: string | null;
  ownersContact?: string | null;
  steps: VerificationStep[];
};

export type VerificationAuthPayload = {
  id: number | string;
  email: string;
  sourceTable: string;
};

export const VERIFIED_FIELD_WARNING =
  "This information has already been verified and can no longer be edited. Please contact the administrator if changes are required.";

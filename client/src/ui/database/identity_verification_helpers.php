<?php

require_once __DIR__ . "/user_verification_helpers.php";
require_once __DIR__ . "/identity_sms.php";

const IDENTITY_VERIFICATION_DOC_MAX_BYTES = 5 * 1024 * 1024;
const IDENTITY_PHONE_OTP_RESEND_SECONDS = 60;

function identityColumnExists(mysqli $conn, string $column): bool
{
    $res = $conn->query("SHOW COLUMNS FROM `user` LIKE '" . $conn->real_escape_string($column) . "'");
    if (!$res) {
        return false;
    }
    $ok = $res->num_rows > 0;
    $res->close();
    return $ok;
}

function identitySchemaReady(mysqli $conn): bool
{
    return identityColumnExists($conn, "PhoneVerified")
        && identityColumnExists($conn, "ValidID")
        && identityColumnExists($conn, "VerificationScore");
}

function identityJsonRespond(int $code, bool $success, string $message, array $extra = []): void
{
    http_response_code($code);
    if (ob_get_level() > 0) {
        $buf = trim((string) ob_get_clean());
        if ($buf !== "") {
            $extra["debugOutput"] = $buf;
        }
    }
    header("Content-Type: application/json; charset=UTF-8");
    echo json_encode(array_merge(["success" => $success, "message" => $message], $extra));
    exit;
}

/**
 * @return array{id: int, email: string, firstname: string, lastname: string, contact: string}
 */
function requireIdentityUserSession(): array
{
    if (!isset($_SESSION["user"]) || !is_array($_SESSION["user"])) {
        identityJsonRespond(401, false, "Please log in to continue.");
    }
    $id = (int) ($_SESSION["user"]["id"] ?? 0);
    $email = trim((string) ($_SESSION["user"]["email"] ?? ""));
    if ($id <= 0 || $email === "") {
        identityJsonRespond(401, false, "Please log in to continue.");
    }
    return [
        "id" => $id,
        "email" => $email,
        "firstname" => trim((string) ($_SESSION["user"]["firstname"] ?? "")),
        "lastname" => trim((string) ($_SESSION["user"]["lastname"] ?? "")),
        "contact" => trim((string) ($_SESSION["user"]["contact"] ?? "")),
    ];
}

/**
 * Resolve the logged-in user from PHP session or request body (same pattern as user_settings.php).
 *
 * @return array{id: int, email: string, firstname: string, lastname: string, contact: string}
 */
function requireIdentityUser(mysqli $conn, ?array $input = null): array
{
    if (isset($_SESSION["user"]) && is_array($_SESSION["user"])) {
        $id = (int) ($_SESSION["user"]["id"] ?? 0);
        $email = trim((string) ($_SESSION["user"]["email"] ?? ""));
        if ($id > 0 && $email !== "") {
            return [
                "id" => $id,
                "email" => $email,
                "firstname" => trim((string) ($_SESSION["user"]["firstname"] ?? "")),
                "lastname" => trim((string) ($_SESSION["user"]["lastname"] ?? "")),
                "contact" => trim((string) ($_SESSION["user"]["contact"] ?? "")),
            ];
        }
    }

    if ($input === null) {
        $raw = file_get_contents("php://input");
        $decoded = json_decode((string) $raw, true);
        $input = is_array($decoded) ? $decoded : $_POST;
    }

    $id = (int) ($input["id"] ?? 0);
    $email = trim((string) ($input["email"] ?? ""));
    $sourceTable = trim((string) ($input["sourceTable"] ?? "user"));

    if ($id <= 0 || $email === "") {
        identityJsonRespond(401, false, "Please log in to continue.");
    }
    if ($sourceTable !== "user") {
        identityJsonRespond(403, false, "Identity verification is only available for registered user accounts.");
    }

    $stmt = $conn->prepare(
        "SELECT id, OwnersFName, OwnersLName, OwnersEmail, OwnersContact FROM `user` WHERE id = ? AND OwnersEmail = ? LIMIT 1"
    );
    if (!$stmt) {
        identityJsonRespond(500, false, "Failed to verify user account.");
    }
    $stmt->bind_param("is", $id, $email);
    if (!$stmt->execute()) {
        $stmt->close();
        identityJsonRespond(500, false, "Failed to verify user account.");
    }
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$row) {
        identityJsonRespond(401, false, "User account not found. Please log in again.");
    }

    return [
        "id" => (int) ($row["id"] ?? 0),
        "email" => trim((string) ($row["OwnersEmail"] ?? "")),
        "firstname" => trim((string) ($row["OwnersFName"] ?? "")),
        "lastname" => trim((string) ($row["OwnersLName"] ?? "")),
        "contact" => trim((string) ($row["OwnersContact"] ?? "")),
    ];
}

function requireIdentityAdminSession(): array
{
    if (!isset($_SESSION["admin"]) || !is_array($_SESSION["admin"])) {
        identityJsonRespond(401, false, "Admin login required.");
    }
    $email = trim((string) ($_SESSION["admin"]["email"] ?? ""));
    if ($email === "") {
        identityJsonRespond(401, false, "Admin login required.");
    }
    return $_SESSION["admin"];
}

/**
 * @return array<string, mixed>|null
 */
function fetchIdentityUserById(mysqli $conn, int $userId): ?array
{
    $stmt = $conn->prepare("SELECT * FROM `user` WHERE id = ? LIMIT 1");
    if (!$stmt) {
        return null;
    }
    $stmt->bind_param("i", $userId);
    if (!$stmt->execute()) {
        $stmt->close();
        return null;
    }
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    return $row ?: null;
}

function userIdDocumentVerified(array $user): bool
{
    return (int) ($user["IDVerified"] ?? 0) === 1;
}

function userSelfieDocumentVerified(array $user): bool
{
    return (int) ($user["SelfieVerified"] ?? 0) === 1;
}

function computeIdentityVerificationScore(array $user): int
{
    $score = 0;
    if ((int) ($user["EmailVerified"] ?? 0) === 1) {
        $score += 20;
    }
    if ((int) ($user["PhoneVerified"] ?? 0) === 1) {
        $score += 20;
    }
    // Document points are only awarded after admin approval — not on upload.
    if (userIdDocumentVerified($user)) {
        $score += 20;
    }
    if (userSelfieDocumentVerified($user)) {
        $score += 20;
    }
    if ((int) ($user["AdminVerified"] ?? 0) === 1) {
        $score += 20;
    }
    return $score;
}

function syncIdentityVerificationScore(mysqli $conn, int $userId): int
{
    $user = fetchIdentityUserById($conn, $userId);
    if (!$user) {
        return 0;
    }
    $score = computeIdentityVerificationScore($user);
    if (!identityColumnExists($conn, "VerificationScore")) {
        return $score;
    }
    $stmt = $conn->prepare("UPDATE `user` SET VerificationScore = ? WHERE id = ?");
    if ($stmt) {
        $stmt->bind_param("ii", $score, $userId);
        $stmt->execute();
        $stmt->close();
    }
    return $score;
}

function identityVerificationStorageRoot(): string
{
    return __DIR__ . "/../storage/user_verification";
}

function identityUserStorageDir(int $userId): string
{
    return identityVerificationStorageRoot() . "/" . $userId;
}

function ensureIdentityStorageDir(int $userId): string
{
    $dir = identityUserStorageDir($userId);
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        identityJsonRespond(500, false, "Could not create verification storage directory.");
    }
    return $dir;
}

/**
 * @return array{emailLocked: bool, firstNameLocked: bool, lastNameLocked: bool, contactLocked: bool}
 */
function buildUserFieldLocks(array $user): array
{
    $emailVerified = (int) ($user["EmailVerified"] ?? 0) === 1;
    $phoneVerified = (int) ($user["PhoneVerified"] ?? 0) === 1;
    $adminVerified = (int) ($user["AdminVerified"] ?? 0) === 1;

    return [
        "emailLocked" => $emailVerified,
        "firstNameLocked" => $emailVerified || $adminVerified,
        "lastNameLocked" => $emailVerified || $adminVerified,
        "contactLocked" => $phoneVerified,
    ];
}

/**
 * @return array{success: bool, message: string, devMode?: bool, devOtp?: string, expiresInMinutes?: int}
 */
function sendContactOtpForUser(mysqli $conn, int $userId): array
{
    if (!identitySchemaReady($conn)) {
        return [
            "success" => false,
            "message" => "Identity verification is not set up. Run database/migrate_user_identity_verification.sql.",
        ];
    }

    $user = fetchIdentityUserById($conn, $userId);
    if (!$user) {
        return ["success" => false, "message" => "User account not found."];
    }

    if ((int) ($user["PhoneVerified"] ?? 0) === 1) {
        return ["success" => true, "message" => "Your mobile number is already verified."];
    }

    $ownersContact = trim((string) ($user["OwnersContact"] ?? ""));
    $phone = normalizePhilippinePhone($ownersContact);
    if ($phone === "" || strlen(preg_replace("/\D/", "", $phone) ?? "") < 10) {
        return [
            "success" => false,
            "message" => "Add a valid contact number in your profile before verifying your phone.",
        ];
    }

    $sessionKey = "phone_otp_sent_at_" . $userId;
    $lastSentTs = (int) ($_SESSION[$sessionKey] ?? 0);
    if ($lastSentTs > 0 && (time() - $lastSentTs) < IDENTITY_PHONE_OTP_RESEND_SECONDS) {
        $wait = IDENTITY_PHONE_OTP_RESEND_SECONDS - (time() - $lastSentTs);
        return [
            "success" => false,
            "message" => "Please wait {$wait} seconds before requesting another code.",
            "retryAfterSeconds" => $wait,
        ];
    }

    $otp = generateUserVerificationOtp();
    $otpHash = hashUserVerificationOtp($otp);
    $expiresAt = identityPhoneOtpExpirySql();

    $stmt = $conn->prepare("UPDATE `user` SET PhoneOtpHash = ?, PhoneOtpExpires = ? WHERE id = ?");
    if (!$stmt) {
        return ["success" => false, "message" => "Failed to prepare phone OTP update."];
    }
    $stmt->bind_param("ssi", $otpHash, $expiresAt, $userId);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        return ["success" => false, "message" => "Failed to save phone OTP.", "error" => $err];
    }
    $stmt->close();
    $_SESSION[$sessionKey] = time();

    $cfg = identityLoadSmsConfig();
    $smsConfigured = !empty($cfg["enabled"]) && identitySmsProviderConfigured($cfg);
    $isLocalhost = userVerificationIsLocalhostRequest();
    $devBypassAllowed = $isLocalhost && !empty($cfg["dev_bypass_sms_on_localhost"]);

    if ($smsConfigured) {
        $smsResult = identitySendContactOtpSms($ownersContact, $otp);
        if ($smsResult["success"]) {
            return [
                "success" => true,
                "message" => "OTP sent successfully to your mobile number.",
                "expiresInMinutes" => IDENTITY_PHONE_OTP_MINUTES,
                "provider" => $smsResult["provider"] ?? null,
                "smsSent" => true,
            ];
        }
        // When SMS is configured, always surface the real provider error (do not silently fall back).
        return [
            "success" => false,
            "message" => $smsResult["message"] ?? "Failed to send OTP via SMS.",
            "provider" => $smsResult["provider"] ?? null,
            "smsError" => $smsResult["error"] ?? null,
        ];
    } elseif (!$devBypassAllowed) {
        return [
            "success" => false,
            "message" => "SMS is not configured. Copy database/sms_config.example.php to sms_config.local.php and add your provider API key.",
        ];
    }

    $dev = identityDevLogPhoneOtp($phone, $otp);
    if (!$dev["success"]) {
        return ["success" => false, "message" => $dev["message"]];
    }

    return [
        "success" => true,
        "message" => "OTP sent successfully. For localhost testing, your code is in storage/dev_phone_otp.log.",
        "devMode" => true,
        "devOtp" => $otp,
        "expiresInMinutes" => IDENTITY_PHONE_OTP_MINUTES,
    ];
}

/**
 * @return array{success: bool, message: string, verification?: array<string, mixed>}
 */
function verifyContactOtpForUser(mysqli $conn, int $userId, string $code): array
{
    if (!identitySchemaReady($conn)) {
        return ["success" => false, "message" => "Identity verification is not set up."];
    }

    $user = fetchIdentityUserById($conn, $userId);
    if (!$user) {
        return ["success" => false, "message" => "User account not found."];
    }

    if ((int) ($user["PhoneVerified"] ?? 0) === 1) {
        $score = syncIdentityVerificationScore($conn, $userId);
        $user["PhoneVerified"] = 1;
        $user["VerificationScore"] = $score;
        return [
            "success" => true,
            "message" => "Your mobile number is already verified.",
            "verification" => buildIdentityVerificationPayload($user, $userId),
        ];
    }

    $storedHash = (string) ($user["PhoneOtpHash"] ?? "");
    if ($storedHash === "") {
        return ["success" => false, "message" => "❌ Invalid OTP Code. Please request a new code first."];
    }

    if (isVerificationExpired($user["PhoneOtpExpires"] ?? null)) {
        return [
            "success" => false,
            "message" => "❌ OTP Expired. Please request a new code.",
            "expired" => true,
        ];
    }

    if (!verifyUserVerificationOtp($code, $storedHash)) {
        return ["success" => false, "message" => "❌ Invalid OTP Code."];
    }

    $stmt = $conn->prepare(
        "UPDATE `user` SET PhoneVerified = 1, PhoneOtpHash = NULL, PhoneOtpExpires = NULL WHERE id = ?"
    );
    if (!$stmt) {
        return ["success" => false, "message" => "Failed to update phone verification."];
    }
    $stmt->bind_param("i", $userId);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        return ["success" => false, "message" => "Failed to update phone verification.", "error" => $err];
    }
    $stmt->close();

    $score = syncIdentityVerificationScore($conn, $userId);
    $user = fetchIdentityUserById($conn, $userId) ?? $user;
    $user["PhoneVerified"] = 1;
    $user["VerificationScore"] = $score;

    return [
        "success" => true,
        "message" => "✅ Phone Number Verified Successfully",
        "verification" => buildIdentityVerificationPayload($user, $userId),
    ];
}

function identitySmsProviderConfigured(array $cfg): bool
{
    if (empty($cfg["enabled"])) {
        return false;
    }
    $provider = strtolower(trim((string) ($cfg["provider"] ?? "semaphore")));
    if ($provider === "twilio") {
        $sid = trim((string) ($cfg["twilio_account_sid"] ?? ""));
        $token = trim((string) ($cfg["twilio_auth_token"] ?? ""));
        $from = trim((string) ($cfg["twilio_from"] ?? ""));
        return $sid !== "" && $token !== "" && $from !== "" && !identitySmsIsPlaceholder($sid);
    }
    if ($provider === "vonage" || $provider === "nexmo") {
        $key = trim((string) ($cfg["vonage_api_key"] ?? ""));
        $secret = trim((string) ($cfg["vonage_api_secret"] ?? ""));
        return $key !== "" && $secret !== "" && !identitySmsIsPlaceholder($key);
    }
    $apiKey = trim((string) ($cfg["semaphore_api_key"] ?? ""));
    return $apiKey !== "" && !identitySmsIsPlaceholder($apiKey);
}

function identityDevLogPhoneOtp(string $phone, string $otp): array
{
    $dir = __DIR__ . "/../storage";
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        return ["success" => false, "message" => "Could not create storage directory for dev phone OTP log."];
    }
    $path = $dir . "/dev_phone_otp.log";
    $line = sprintf("[%s] phone=%s otp=%s\n", date("Y-m-d H:i:s"), $phone, $otp);
    if (@file_put_contents($path, $line, FILE_APPEND | LOCK_EX) === false) {
        return ["success" => false, "message" => "Could not write dev phone OTP log."];
    }
    return [
        "success" => true,
        "message" => "Dev mode: phone OTP logged locally (see storage/dev_phone_otp.log).",
        "devLogged" => true,
    ];
}

function normalizePhilippinePhone(string $raw): string
{
    $digits = preg_replace("/\D/", "", $raw) ?? "";
    if ($digits === "") {
        return "";
    }
    if (strncmp($digits, "63", 2) === 0 && strlen($digits) >= 12) {
        return "+" . $digits;
    }
    if (strncmp($digits, "0", 1) === 0 && strlen($digits) >= 11) {
        return "+63" . substr($digits, 1);
    }
    if (strlen($digits) === 10 && strncmp($digits, "9", 1) === 0) {
        return "+63" . $digits;
    }
    return $digits;
}

function identityMarkSubmittedIfReady(mysqli $conn, int $userId): void
{
    if (!identityColumnExists($conn, "VerificationSubmittedAt")) {
        return;
    }
    $user = fetchIdentityUserById($conn, $userId);
    if (!$user) {
        return;
    }
    $hasId = trim((string) ($user["ValidID"] ?? "")) !== "";
    $hasSelfie = trim((string) ($user["SelfieWithID"] ?? "")) !== "";
    if (!$hasId || !$hasSelfie) {
        return;
    }
    $stmt = $conn->prepare("UPDATE `user` SET VerificationSubmittedAt = CURRENT_TIMESTAMP WHERE id = ?");
    if ($stmt) {
        $stmt->bind_param("i", $userId);
        $stmt->execute();
        $stmt->close();
    }
}

/**
 * Reset document verification flags when a user uploads or replaces documents.
 */
function identityResetDocumentVerificationOnUpload(mysqli $conn, int $userId, string $document): bool
{
    $document = strtolower(trim($document));
    if ($document === "valid_id") {
        $sql = "UPDATE `user` SET IDVerified = 0, SelfieVerified = 0, AdminVerified = 0, VerificationRejected = 0, VerificationRejectReason = NULL WHERE id = ?";
    } elseif ($document === "selfie") {
        $sql = "UPDATE `user` SET IDVerified = 0, SelfieVerified = 0, AdminVerified = 0, VerificationRejected = 0, VerificationRejectReason = NULL WHERE id = ?";
    } else {
        return false;
    }

    if (!identityColumnExists($conn, "IDVerified")) {
        $sql = "UPDATE `user` SET AdminVerified = 0, VerificationRejected = 0, VerificationRejectReason = NULL WHERE id = ?";
    }

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return false;
    }
    $stmt->bind_param("i", $userId);
    $ok = $stmt->execute();
    $stmt->close();
    return $ok;
}

/**
 * @param array<string, string> $allowedMimeTypes
 */
function identityUploadDocument(string $fieldName, string $uploadDir, array $allowedMimeTypes): string
{
    if (!isset($_FILES[$fieldName]) || $_FILES[$fieldName]["error"] === UPLOAD_ERR_NO_FILE) {
        identityJsonRespond(400, false, "No file uploaded.");
    }

    $file = $_FILES[$fieldName];
    if ($file["error"] !== UPLOAD_ERR_OK) {
        identityJsonRespond(400, false, "Upload failed.");
    }
    if ($file["size"] > IDENTITY_VERIFICATION_DOC_MAX_BYTES) {
        identityJsonRespond(400, false, "File must be 5MB or less.");
    }

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = $finfo ? finfo_file($finfo, $file["tmp_name"]) : "";
    if ($finfo) {
        finfo_close($finfo);
    }
    if ($mimeType === "" || !isset($allowedMimeTypes[$mimeType])) {
        identityJsonRespond(400, false, "Invalid file type.");
    }

    $extension = $allowedMimeTypes[$mimeType];
    $safeField = preg_replace("/[^a-zA-Z0-9_-]/", "_", $fieldName) ?? $fieldName;
    $fileName = $safeField . "_" . uniqid("", true) . "." . $extension;
    $destination = rtrim($uploadDir, "/\\") . DIRECTORY_SEPARATOR . $fileName;

    if (!move_uploaded_file($file["tmp_name"], $destination)) {
        identityJsonRespond(500, false, "Unable to store uploaded file.");
    }

    return $fileName;
}

function identityDeleteStoredFile(int $userId, string $storedName): void
{
    $name = trim($storedName);
    if ($name === "" || strpos($name, "/") !== false || strpos($name, "\\") !== false) {
        return;
    }
    $path = identityUserStorageDir($userId) . "/" . $name;
    if (is_file($path)) {
        @unlink($path);
    }
}

/**
 * @return array<string, mixed>
 */
function buildIdentityVerificationPayload(array $user, int $userId): array
{
    $score = computeIdentityVerificationScore($user);
    $emailDone = (int) ($user["EmailVerified"] ?? 0) === 1;
    $phoneDone = (int) ($user["PhoneVerified"] ?? 0) === 1;
    $validId = trim((string) ($user["ValidID"] ?? ""));
    $selfie = trim((string) ($user["SelfieWithID"] ?? ""));
    $idVerified = userIdDocumentVerified($user);
    $selfieVerified = userSelfieDocumentVerified($user);
    $validIdUploaded = $validId !== "";
    $selfieUploaded = $selfie !== "";
    $adminDone = (int) ($user["AdminVerified"] ?? 0) === 1;
    $rejected = (int) ($user["VerificationRejected"] ?? 0) === 1;
    $bothSubmitted = $validIdUploaded && $selfieUploaded;
    $awaitingAdminReview = $bothSubmitted && !$adminDone && !$rejected;

    $validIdStatus = $idVerified ? "complete" : ($validIdUploaded ? "pending_review" : "pending");
    $selfieStatus = $selfieVerified ? "complete" : ($selfieUploaded ? "pending_review" : "pending");
    $adminStatus = $adminDone ? "complete" : ($rejected ? "rejected" : ($bothSubmitted ? "pending_review" : "pending"));

    $docBase = "user_verification_document.php";

    return [
        "score" => $score,
        "maxScore" => 100,
        "emailVerified" => $emailDone,
        "phoneVerified" => $phoneDone,
        "validIdUploaded" => $validIdUploaded,
        "selfieUploaded" => $selfieUploaded,
        "validIdVerified" => $idVerified,
        "selfieVerified" => $selfieVerified,
        "adminVerified" => $adminDone,
        "adminRejected" => $rejected,
        "documentsSubmitted" => $bothSubmitted,
        "awaitingAdminReview" => $awaitingAdminReview,
        "rejectReason" => trim((string) ($user["VerificationRejectReason"] ?? "")) ?: null,
        "submittedAt" => $user["VerificationSubmittedAt"] ?? null,
        "ownersContact" => trim((string) ($user["OwnersContact"] ?? "")),
        "validIdUrl" => $validIdUploaded ? $docBase . "?type=valid_id&userId=" . $userId : null,
        "selfieUrl" => $selfieUploaded ? $docBase . "?type=selfie&userId=" . $userId : null,
        "steps" => [
            [
                "key" => "email",
                "label" => $emailDone ? "Email Verified" : "Email Verification Pending",
                "done" => $emailDone,
                "points" => $emailDone ? 20 : 0,
                "status" => $emailDone ? "complete" : "pending",
            ],
            [
                "key" => "phone",
                "label" => $phoneDone ? "Phone Verified" : "Phone Verification Pending",
                "done" => $phoneDone,
                "points" => $phoneDone ? 20 : 0,
                "status" => $phoneDone ? "complete" : "pending",
            ],
            [
                "key" => "validId",
                "label" => $idVerified
                    ? "Valid ID Verified"
                    : ($validIdUploaded ? "Valid ID Pending Review" : "Valid ID Pending"),
                "done" => $idVerified,
                "points" => $idVerified ? 20 : 0,
                "status" => $validIdStatus,
            ],
            [
                "key" => "selfie",
                "label" => $selfieVerified
                    ? "Selfie Verified"
                    : ($selfieUploaded ? "Selfie Verification Pending Review" : "Selfie Verification Pending"),
                "done" => $selfieVerified,
                "points" => $selfieVerified ? 20 : 0,
                "status" => $selfieStatus,
            ],
            [
                "key" => "admin",
                "label" => $adminDone
                    ? "Admin Approved"
                    : ($rejected ? "Verification Rejected" : "Admin Approval Pending"),
                "done" => $adminDone,
                "points" => $adminDone ? 20 : 0,
                "status" => $adminStatus,
            ],
        ],
    ];
}

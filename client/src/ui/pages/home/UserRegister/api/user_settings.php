<?php
session_start();
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed. Use POST."
    ]);
    exit;
}

require_once __DIR__ . "/../../../../database/config.php";
require_once __DIR__ . "/../../../../database/identity_verification_helpers.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra));
    exit;
}

function parseCooldown(string $createdOn, string $lastActivity): array
{
    $createdTs = strtotime($createdOn);
    $lastTs = strtotime($lastActivity);
    $nowTs = time();
    $cooldownSeconds = 30 * 24 * 60 * 60;

    if ($createdTs === false || $lastTs === false) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $hasUpdatedName = ($lastTs - $createdTs) > 5;
    if (!$hasUpdatedName) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $nextAllowedTs = $lastTs + $cooldownSeconds;
    if ($nowTs >= $nextAllowedTs) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => date("c", $nextAllowedTs)
        ];
    }

    $remainingDays = (int) ceil(($nextAllowedTs - $nowTs) / (24 * 60 * 60));
    return [
        "canEdit" => false,
        "remainingDays" => $remainingDays,
        "nextAllowedAt" => date("c", $nextAllowedTs)
    ];
}

function parseSessionCooldown(int $userId): array
{
    $key = "user_name_updated_at_" . $userId;
    $raw = isset($_SESSION[$key]) ? (string) $_SESSION[$key] : "";
    if ($raw === "") {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $lastTs = strtotime($raw);
    if ($lastTs === false) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => null
        ];
    }

    $cooldownSeconds = 30 * 24 * 60 * 60;
    $nextAllowedTs = $lastTs + $cooldownSeconds;
    $nowTs = time();

    if ($nowTs >= $nextAllowedTs) {
        return [
            "canEdit" => true,
            "remainingDays" => 0,
            "nextAllowedAt" => date("c", $nextAllowedTs)
        ];
    }

    return [
        "canEdit" => false,
        "remainingDays" => (int) ceil(($nextAllowedTs - $nowTs) / (24 * 60 * 60)),
        "nextAllowedAt" => date("c", $nextAllowedTs)
    ];
}

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$id = (int) ($input["id"] ?? 0);
$email = trim((string) ($input["email"] ?? ""));
$sourceTable = trim((string) ($input["sourceTable"] ?? ""));
$action = trim((string) ($input["action"] ?? "load"));

if ($id <= 0 || $email === "" || $sourceTable === "") {
    respond(400, false, "Missing required user identifiers.");
}

if (!in_array($sourceTable, ["saleclients", "rentclients", "user"], true)) {
    respond(400, false, "Invalid user table.");
}

if ($sourceTable === "user" && $action === "send_contact_otp") {
    $otpResult = sendContactOtpForUser($conn, $id);
    if (!$otpResult["success"]) {
        $status = isset($otpResult["retryAfterSeconds"]) ? 429 : 400;
        respond($status, false, $otpResult["message"], $otpResult);
    }
    respond(200, true, $otpResult["message"], $otpResult);
}

if ($sourceTable === "user" && $action === "verify_contact_otp") {
    $code = preg_replace("/\D/", "", (string) ($input["code"] ?? $input["otp"] ?? ""));
    if (strlen($code) !== 6) {
        respond(400, false, "Please enter the 6-digit verification code.");
    }
    $verifyResult = verifyContactOtpForUser($conn, $id, $code);
    if (!$verifyResult["success"]) {
        respond(400, false, $verifyResult["message"], $verifyResult);
    }
    $locks = buildUserFieldLocks(fetchIdentityUserById($conn, $id) ?? []);
    respond(200, true, $verifyResult["message"], [
        "verification" => $verifyResult["verification"] ?? null,
        "fieldLocks" => $locks,
    ]);
}

$settingsSql = $sourceTable === "user"
    ? "SELECT * FROM `user` WHERE id = ? AND OwnersEmail = ? LIMIT 1"
    : "SELECT id, OwnersFName, OwnersLName, OwnersContact, OwnersEmail, TypeClient, CreatedOn, LastActivity FROM {$sourceTable} WHERE id = ? AND OwnersEmail = ? LIMIT 1";

$sql = $settingsSql;
$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare settings query.");
}

$stmt->bind_param("is", $id, $email);
if (!$stmt->execute()) {
    $stmt->close();
    respond(500, false, "Failed to fetch user settings.");
}

$result = $stmt->get_result();
$user = $result ? $result->fetch_assoc() : null;
$stmt->close();

if (!$user) {
    respond(404, false, "User account not found.");
}

$cooldown = $sourceTable === "user"
    ? parseSessionCooldown($id)
    : parseCooldown((string) ($user["CreatedOn"] ?? ""), (string) ($user["LastActivity"] ?? ""));

$response = [
    "user" => [
        "id" => $user["id"],
        "firstname" => $user["OwnersFName"],
        "lastname" => $user["OwnersLName"],
        "contact" => $user["OwnersContact"] ?? "",
        "email" => $user["OwnersEmail"],
        "typeClient" => $user["TypeClient"] ?? null,
        "sourceTable" => $sourceTable,
        "canEditName" => $cooldown["canEdit"],
        "remainingDays" => $cooldown["remainingDays"],
        "nextAllowedAt" => $cooldown["nextAllowedAt"],
    ],
];

if ($sourceTable === "user") {
    $userId = (int) ($user["id"] ?? 0);
    $response["fieldLocks"] = buildUserFieldLocks($user);
    if (identitySchemaReady($conn)) {
        $score = syncIdentityVerificationScore($conn, $userId);
        $user["VerificationScore"] = $score;
        $response["verification"] = buildIdentityVerificationPayload($user, $userId);
        $response["verificationSchemaReady"] = true;
    } else {
        $emailDone = userHasEmailVerifiedColumn($conn) && (int) ($user["EmailVerified"] ?? 1) === 1;
        $response["verification"] = [
            "score" => $emailDone ? 20 : 0,
            "maxScore" => 100,
            "emailVerified" => $emailDone,
            "phoneVerified" => false,
            "validIdUploaded" => false,
            "selfieUploaded" => false,
            "validIdVerified" => false,
            "selfieVerified" => false,
            "documentsSubmitted" => false,
            "awaitingAdminReview" => false,
            "adminVerified" => false,
            "adminRejected" => false,
            "rejectReason" => null,
            "submittedAt" => null,
            "validIdUrl" => null,
            "selfieUrl" => null,
            "ownersContact" => trim((string) ($user["OwnersContact"] ?? "")),
            "steps" => [
                ["key" => "email", "label" => "Email Verified", "done" => $emailDone, "points" => $emailDone ? 20 : 0, "status" => $emailDone ? "complete" : "pending"],
                ["key" => "phone", "label" => "Phone Verification Pending", "done" => false, "points" => 0, "status" => "pending"],
                ["key" => "validId", "label" => "Valid ID Pending", "done" => false, "points" => 0, "status" => "pending"],
                ["key" => "selfie", "label" => "Selfie Verification Pending", "done" => false, "points" => 0, "status" => "pending"],
                ["key" => "admin", "label" => "Admin Approval Pending", "done" => false, "points" => 0, "status" => "pending"],
            ],
        ];
        $response["verificationSchemaReady"] = false;
        $response["verificationSetupMessage"] = "Run database/migrate_user_identity_verification.sql to enable full verification.";
    }
    $response["user"]["ownersContact"] = trim((string) ($user["OwnersContact"] ?? ""));
}

respond(200, true, "Settings loaded.", $response);

<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    require_once __DIR__ . "/../../../../database/identity_verification_helpers.php";
    identityJsonRespond(405, false, "Method not allowed.");
}

require_once __DIR__ . "/../../../../database/config.php";
require_once __DIR__ . "/../../../../database/identity_verification_helpers.php";

$sessionUser = requireIdentityUser($conn, $_POST);

if (!identitySchemaReady($conn)) {
    identityJsonRespond(503, false, "Identity verification is not set up.");
}

$user = fetchIdentityUserById($conn, $sessionUser["id"]);
if (!$user) {
    identityJsonRespond(404, false, "User account not found.");
}

if (trim((string) ($user["ValidID"] ?? "")) === "") {
    identityJsonRespond(400, false, "Please upload your valid ID before submitting a selfie.");
}

$uploadDir = ensureIdentityStorageDir($sessionUser["id"]);
$allowed = [
    "image/jpeg" => "jpg",
    "image/png" => "png",
    "image/webp" => "webp",
];

$oldFile = trim((string) ($user["SelfieWithID"] ?? ""));
$fileName = identityUploadDocument("selfieWithId", $uploadDir, $allowed);
if ($oldFile !== "") {
    identityDeleteStoredFile($sessionUser["id"], $oldFile);
}

identityResetDocumentVerificationOnUpload($conn, $sessionUser["id"], "selfie");

$stmt = $conn->prepare("UPDATE `user` SET SelfieWithID = ? WHERE id = ?");
if (!$stmt) {
    identityJsonRespond(500, false, "Failed to save selfie record.");
}
$stmt->bind_param("si", $fileName, $sessionUser["id"]);
if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    identityJsonRespond(500, false, "Failed to save selfie record.", ["error" => $err]);
}
$stmt->close();

identityMarkSubmittedIfReady($conn, $sessionUser["id"]);
$score = syncIdentityVerificationScore($conn, $sessionUser["id"]);
$user = fetchIdentityUserById($conn, $sessionUser["id"]) ?? $user;
$user["SelfieWithID"] = $fileName;
$user["VerificationScore"] = $score;

$payload = buildIdentityVerificationPayload($user, $sessionUser["id"]);
$message = !empty($payload["awaitingAdminReview"])
    ? "✅ Documents submitted. ⏳ Waiting for admin review."
    : "✅ Selfie submitted. ⏳ Pending admin review.";

identityJsonRespond(200, true, $message, [
    "verification" => $payload,
]);

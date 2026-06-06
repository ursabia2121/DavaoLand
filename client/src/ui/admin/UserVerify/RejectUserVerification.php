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

require_once __DIR__ . "/../../database/config.php";
require_once __DIR__ . "/../../database/identity_verification_helpers.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    identityJsonRespond(405, false, "Method not allowed.");
}

requireIdentityAdminSession();

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$userId = (int) ($input["userId"] ?? $input["id"] ?? 0);
$reason = trim((string) ($input["reason"] ?? $input["rejectReason"] ?? ""));

if ($userId <= 0) {
    identityJsonRespond(400, false, "Valid user id is required.");
}
if ($reason === "") {
    identityJsonRespond(400, false, "Rejection reason is required.");
}
if (strlen($reason) > 500) {
    identityJsonRespond(400, false, "Rejection reason must be 500 characters or less.");
}

$user = fetchIdentityUserById($conn, $userId);
if (!$user) {
    identityJsonRespond(404, false, "User not found.");
}

if (identityColumnExists($conn, "IDVerified")) {
    $stmt = $conn->prepare(
        "UPDATE `user` SET IDVerified = 0, SelfieVerified = 0, AdminVerified = 0, VerificationRejected = 1, VerificationRejectReason = ? WHERE id = ?"
    );
} else {
    $stmt = $conn->prepare(
        "UPDATE `user` SET AdminVerified = 0, VerificationRejected = 1, VerificationRejectReason = ? WHERE id = ?"
    );
}
if (!$stmt) {
    identityJsonRespond(500, false, "Failed to reject verification.");
}
$stmt->bind_param("si", $reason, $userId);
if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    identityJsonRespond(500, false, "Failed to reject verification.", ["error" => $err]);
}
$stmt->close();

$score = syncIdentityVerificationScore($conn, $userId);

identityJsonRespond(200, true, "❌ Verification rejected. User may re-upload documents.", [
    "userId" => $userId,
    "verificationScore" => $score,
]);

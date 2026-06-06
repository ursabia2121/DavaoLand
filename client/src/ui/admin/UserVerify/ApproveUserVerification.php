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
if ($userId <= 0) {
    identityJsonRespond(400, false, "Valid user id is required.");
}

$user = fetchIdentityUserById($conn, $userId);
if (!$user) {
    identityJsonRespond(404, false, "User not found.");
}

if (trim((string) ($user["ValidID"] ?? "")) === "" || trim((string) ($user["SelfieWithID"] ?? "")) === "") {
    identityJsonRespond(400, false, "User has not submitted both required documents.");
}

if (identityColumnExists($conn, "IDVerified")) {
    $stmt = $conn->prepare(
        "UPDATE `user` SET IDVerified = 1, SelfieVerified = 1, AdminVerified = 1, VerificationRejected = 0, VerificationRejectReason = NULL WHERE id = ?"
    );
} else {
    $stmt = $conn->prepare(
        "UPDATE `user` SET AdminVerified = 1, VerificationRejected = 0, VerificationRejectReason = NULL WHERE id = ?"
    );
}
if (!$stmt) {
    identityJsonRespond(500, false, "Failed to approve verification.");
}
$stmt->bind_param("i", $userId);
if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    identityJsonRespond(500, false, "Failed to approve verification.", ["error" => $err]);
}
$stmt->close();

$score = syncIdentityVerificationScore($conn, $userId);

identityJsonRespond(200, true, "✅ User fully verified. Identity documents approved.", [
    "userId" => $userId,
    "verificationScore" => $score,
]);

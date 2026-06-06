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
    echo json_encode(["success" => false, "message" => "Method not allowed. Use POST."]);
    exit;
}

require_once __DIR__ . "/../../../../database/config.php";
require_once __DIR__ . "/../../../../database/user_verification_helpers.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    echo json_encode(array_merge(["success" => $success, "message" => $message], $extra));
    exit;
}

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$email = strtolower(trim((string) ($input["email"] ?? "")));

if ($email === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, false, "A valid email is required.");
}

$checkStmt = $conn->prepare("SELECT id FROM `user` WHERE OwnersEmail = ? LIMIT 1");
if ($checkStmt) {
    $checkStmt->bind_param("s", $email);
    $checkStmt->execute();
    $existing = $checkStmt->get_result()->fetch_assoc();
    $checkStmt->close();
    if ($existing) {
        respond(409, false, "This email is already registered. Please log in.");
    }
}

$pending = fetchPendingRegistration($conn, $email);
if (!$pending["success"] || !isset($pending["row"])) {
    respond(404, false, $pending["message"]);
}

$row = $pending["row"];

if (!canResendVerification($row["CreatedOn"] ?? null)) {
    respond(429, false, "Please wait a moment before requesting another code.", [
        "retryAfterSeconds" => USER_VERIFICATION_RESEND_COOLDOWN_SECONDS,
    ]);
}

$otp = generateUserVerificationOtp();
$otpHash = hashUserVerificationOtp($otp);
$expiresAt = userVerificationExpirySql();

$update = $conn->prepare(
    "UPDATE `user_registration_pending`
     SET VerificationCode = ?, VerificationExpires = ?, CreatedOn = CURRENT_TIMESTAMP
     WHERE OwnersEmail = ?"
);
if (!$update) {
    respond(500, false, "Failed to prepare resend update.");
}
$update->bind_param("sss", $otpHash, $expiresAt, $email);
if (!$update->execute()) {
    $err = $update->error;
    $update->close();
    respond(500, false, "Failed to update verification code.", ["error" => $err]);
}
$update->close();

$mailResult = sendUserVerificationEmail($email, (string) ($row["OwnersFName"] ?? ""), $otp);
if (!$mailResult["success"]) {
    respond(500, false, $mailResult["message"], isset($mailResult["error"]) ? ["error" => $mailResult["error"]] : []);
}

respond(200, true, "A new verification code has been sent to your email.", [
    "expiresAt" => $expiresAt,
    "expiresInMinutes" => USER_VERIFICATION_OTP_MINUTES,
]);

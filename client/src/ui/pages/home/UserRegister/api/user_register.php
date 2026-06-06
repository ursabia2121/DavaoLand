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
        "message" => "Method not allowed. Use POST.",
    ]);
    exit;
}

require_once __DIR__ . "/../../../../database/config.php";
require_once __DIR__ . "/../../../../database/user_verification_helpers.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message,
    ], $extra));
    exit;
}

function getPasswordColumnLength(mysqli $conn): ?int
{
    $sql = "SELECT CHARACTER_MAXIMUM_LENGTH AS max_len
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'user'
              AND COLUMN_NAME = 'OwnersPassword'
            LIMIT 1";
    $res = $conn->query($sql);
    if (!$res) {
        return null;
    }
    $row = $res->fetch_assoc();
    if (!$row || !isset($row["max_len"])) {
        return null;
    }
    return (int) $row["max_len"];
}

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$firstname = trim((string) ($input["firstname"] ?? ""));
$lastname = trim((string) ($input["lastname"] ?? ""));
$contact = trim((string) ($input["contact"] ?? ""));
$emailRaw = trim((string) ($input["email"] ?? ""));
$email = strtolower($emailRaw);
$password = (string) ($input["password"] ?? "");
$confirmPassword = (string) ($input["confirmPassword"] ?? "");

if ($firstname === "" || $lastname === "" || $contact === "" || $emailRaw === "" || $password === "" || $confirmPassword === "") {
    respond(400, false, "All fields are required.");
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, false, "Invalid email format.");
}

if (!ctype_digit($contact)) {
    respond(400, false, "Contact must contain numbers only.");
}

$contactLen = strlen($contact);
if ($contactLen < 7 || $contactLen > 32) {
    respond(400, false, "Contact must be between 7 and 32 digits.");
}

if (strlen($password) < 8) {
    respond(400, false, "Password must be at least 8 characters long.");
}

if (!hash_equals($password, $confirmPassword)) {
    respond(400, false, "Password and Confirm Password do not match.");
}

if (!userRegistrationPendingTableExists($conn)) {
    respond(500, false, "Email verification is not configured. Run database/migrate_user_email_verification.sql.");
}

$hasVerifiedCol = userHasEmailVerifiedColumn($conn);
$checkSql = $hasVerifiedCol
    ? "SELECT id, EmailVerified FROM `user` WHERE OwnersEmail = ? LIMIT 1"
    : "SELECT id FROM `user` WHERE OwnersEmail = ? LIMIT 1";
$checkStmt = $conn->prepare($checkSql);
if (!$checkStmt) {
    respond(500, false, "Failed to prepare duplicate check query.");
}

$checkStmt->bind_param("s", $email);
if (!$checkStmt->execute()) {
    $checkStmt->close();
    respond(500, false, "Failed to check existing user.");
}
$existing = $checkStmt->get_result()->fetch_assoc();
$checkStmt->close();

if ($existing) {
    $verified = $hasVerifiedCol
        ? (int) ($existing["EmailVerified"] ?? 1) === 1
        : true;
    if ($verified) {
        respond(409, false, "Email is already registered.");
    }
    respond(409, false, "Email is already registered but not verified. Use resend code or contact support.");
}

$hashedPassword = password_hash($password, PASSWORD_DEFAULT);
if ($hashedPassword === false) {
    respond(500, false, "Failed to secure password.");
}

$passwordColumnLength = getPasswordColumnLength($conn);
if ($passwordColumnLength !== null && $passwordColumnLength < strlen($hashedPassword)) {
    respond(500, false, "Database misconfiguration: `user.OwnersPassword` is too short for encrypted passwords. Set it to VARCHAR(255).");
}

$otp = generateUserVerificationOtp();
$otpHash = hashUserVerificationOtp($otp);
$expiresAt = userVerificationExpirySql();

$pendingResult = upsertPendingRegistration($conn, [
    "firstname" => $firstname,
    "lastname" => $lastname,
    "contact" => $contact,
    "email" => $email,
    "passwordHash" => $hashedPassword,
], $otpHash, $expiresAt);

if (!$pendingResult["success"]) {
    respond(500, false, $pendingResult["message"], $pendingResult);
}

$mailResult = sendUserVerificationEmail($email, $firstname, $otp);
if (!$mailResult["success"]) {
    deletePendingRegistration($conn, $email);
    respond(500, false, $mailResult["message"], isset($mailResult["error"]) ? ["error" => $mailResult["error"]] : []);
}

$verifyMessage = "Please verify your email address. A verification code has been sent to your email.";
if (!empty($mailResult["devLogged"])) {
    $verifyMessage = "Please verify your email address. For local testing, your code was written to client/src/ui/storage/dev_verification_otp.log (SMTP bypassed).";
}

respond(200, true, $verifyMessage, [
    "requiresVerification" => true,
    "email" => $email,
    "expiresAt" => $expiresAt,
    "expiresInMinutes" => USER_VERIFICATION_OTP_MINUTES,
    "devLogged" => !empty($mailResult["devLogged"]),
]);

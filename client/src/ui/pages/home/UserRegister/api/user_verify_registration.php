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
$code = preg_replace("/\D/", "", (string) ($input["code"] ?? $input["otp"] ?? ""));

if ($email === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, false, "A valid email is required.");
}

if (strlen($code) < 6) {
    respond(400, false, "Please enter the 6-digit verification code.");
}

$pending = fetchPendingRegistration($conn, $email);
if (!$pending["success"] || !isset($pending["row"])) {
    respond(404, false, $pending["message"]);
}

$row = $pending["row"];

if (isVerificationExpired($row["VerificationExpires"] ?? null)) {
    respond(400, false, "Verification code has expired. Please request a new code.");
}

$storedHash = (string) ($row["VerificationCode"] ?? "");
if (!verifyUserVerificationOtp($code, $storedHash)) {
    respond(400, false, "Incorrect verification code. Please try again.");
}

$checkStmt = $conn->prepare("SELECT id FROM `user` WHERE OwnersEmail = ? LIMIT 1");
if (!$checkStmt) {
    respond(500, false, "Failed to prepare duplicate check.");
}
$checkStmt->bind_param("s", $email);
$checkStmt->execute();
$existing = $checkStmt->get_result()->fetch_assoc();
$checkStmt->close();

if ($existing) {
    deletePendingRegistration($conn, $email);
    respond(409, false, "This email is already registered. Please log in.");
}

$firstname = (string) $row["OwnersFName"];
$lastname = (string) $row["OwnersLName"];
$contact = (string) $row["OwnersContact"];
$passwordHash = (string) $row["OwnersPassword"];

$hasVerifiedCol = userHasEmailVerifiedColumn($conn);

if ($hasVerifiedCol) {
    $insertSql = "INSERT INTO `user` (OwnersFName, OwnersLName, OwnersContact, OwnersEmail, OwnersPassword, EmailVerified, VerificationCode, VerificationExpires)
                  VALUES (?, ?, ?, ?, ?, 1, NULL, NULL)";
} else {
    $insertSql = "INSERT INTO `user` (OwnersFName, OwnersLName, OwnersContact, OwnersEmail, OwnersPassword) VALUES (?, ?, ?, ?, ?)";
}

$insertStmt = $conn->prepare($insertSql);
if (!$insertStmt) {
    respond(500, false, "Failed to prepare registration query.");
}

$insertStmt->bind_param("sssss", $firstname, $lastname, $contact, $email, $passwordHash);
if (!$insertStmt->execute()) {
    $dbError = $insertStmt->error;
    $insertStmt->close();
    respond(500, false, "Unable to create account.", ["error" => $dbError]);
}
$newId = $insertStmt->insert_id;
$insertStmt->close();

deletePendingRegistration($conn, $email);

$authenticatedUser = [
    "id" => $newId,
    "firstname" => $firstname,
    "lastname" => $lastname,
    "email" => $email,
    "contact" => $contact,
    "sourceTable" => "user",
];

$_SESSION["user"] = $authenticatedUser;

respond(201, true, "Email verified. Your account has been created.", [
    "user" => $authenticatedUser,
]);

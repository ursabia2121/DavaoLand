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
require_once __DIR__ . "/../../../../database/user_verification_helpers.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra));
    exit;
}

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$email = trim((string) ($input["OwnersEmail"] ?? $input["email"] ?? ""));
$password = (string) ($input["OwnersPassword"] ?? $input["password"] ?? "");

if ($email === "" || $password === "") {
    respond(400, false, "Email and password are required.");
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, false, "Invalid email format.");
}

$hasVerifiedCol = userHasEmailVerifiedColumn($conn);
$sql = $hasVerifiedCol
    ? "SELECT id, OwnersFName, OwnersLName, OwnersEmail, OwnersContact, OwnersPassword, EmailVerified FROM `user` WHERE OwnersEmail = ? LIMIT 1"
    : "SELECT id, OwnersFName, OwnersLName, OwnersEmail, OwnersContact, OwnersPassword FROM `user` WHERE OwnersEmail = ? LIMIT 1";
$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare login query.");
}

$stmt->bind_param("s", $email);
if (!$stmt->execute()) {
    $stmt->close();
    respond(500, false, "Login query failed.");
}

$result = $stmt->get_result();
$user = $result ? $result->fetch_assoc() : null;
$stmt->close();

if (!$user) {
    respond(401, false, "Invalid email or password.");
}

$storedPassword = (string) ($user["OwnersPassword"] ?? "");
if ($storedPassword === "") {
    respond(401, false, "Invalid email or password.");
}

if (strlen($storedPassword) < 60) {
    respond(500, false, "Stored password format is invalid. Update `user.OwnersPassword` to VARCHAR(255) and re-register affected accounts.");
}

if (!password_verify($password, $storedPassword)) {
    respond(401, false, "Invalid email or password.");
}

if ($hasVerifiedCol && (int) ($user["EmailVerified"] ?? 0) !== 1) {
    respond(403, false, "Please verify your email before logging in.");
}

$authenticatedUser = [
    "id" => $user["id"],
    "firstname" => $user["OwnersFName"],
    "lastname" => $user["OwnersLName"],
    "email" => $user["OwnersEmail"],
    "contact" => trim((string) ($user["OwnersContact"] ?? "")),
    "sourceTable" => "user",
];

$_SESSION["user"] = $authenticatedUser;

respond(200, true, "Login successful.", [
    "user" => $authenticatedUser
]);

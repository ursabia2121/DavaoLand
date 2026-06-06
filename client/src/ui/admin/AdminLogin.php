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

require_once __DIR__ . "/../database/config.php";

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
    // Fallback for form-data or x-www-form-urlencoded requests
    $input = $_POST;
}

$email = isset($input["email"]) ? trim((string) $input["email"]) : "";
$password = isset($input["password"]) ? (string) $input["password"] : "";

if ($email === "" || $password === "") {
    respond(400, false, "Email and password are required.");
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, false, "Invalid email format.");
}

$sql = "SELECT id, Firstname AS name, Lastname AS lastname, Email AS email, Password AS password FROM admin WHERE Email = ? LIMIT 1";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    respond(500, false, "Failed to prepare login query.");
}

$stmt->bind_param("s", $email);
if (!$stmt->execute()) {
    respond(500, false, "Login query failed.");
}
$result = $stmt->get_result();
$admin = $result ? $result->fetch_assoc() : null;
$stmt->close();

if (!$admin) {
    respond(401, false, "Invalid email or password.");
}

$storedPassword = (string) $admin["password"];
$isPasswordValid = password_verify($password, $storedPassword) || hash_equals($storedPassword, $password);

if (!$isPasswordValid) {
    respond(401, false, "Invalid email or password.");
}

unset($admin["password"]);

unset($_SESSION["user"]);
foreach (array_keys($_SESSION) as $key) {
    if (is_string($key) && strpos($key, "user_name_updated_at_") === 0) {
        unset($_SESSION[$key]);
    }
}

$_SESSION["admin"] = $admin;

respond(200, true, "Login successful.", [
    "admin" => $admin
]);

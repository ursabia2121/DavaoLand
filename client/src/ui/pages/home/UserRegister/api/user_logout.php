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

// Clear only site-user data. Admin uses the same PHP session cookie but `$_SESSION["admin"]`
// must remain valid when an administrator logs out of the public site or when both roles
// were never mixed — never wipe the entire session here.
unset($_SESSION["user"]);
foreach (array_keys($_SESSION) as $key) {
    if (is_string($key) && strpos($key, "user_name_updated_at_") === 0) {
        unset($_SESSION[$key]);
    }
}

echo json_encode([
    "success" => true,
    "message" => "Logged out successfully.",
]);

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

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$sessionUser = requireIdentityUser($conn, $input);

$code = preg_replace("/\D/", "", (string) ($input["code"] ?? $input["otp"] ?? ""));
if (strlen($code) !== 6) {
    identityJsonRespond(400, false, "Please enter the 6-digit verification code.");
}

$result = verifyContactOtpForUser($conn, $sessionUser["id"], $code);
if (!$result["success"]) {
    identityJsonRespond(400, false, $result["message"], $result);
}

$locks = buildUserFieldLocks(fetchIdentityUserById($conn, $sessionUser["id"]) ?? []);
identityJsonRespond(200, true, $result["message"], [
    "verification" => $result["verification"] ?? null,
    "fieldLocks" => $locks,
]);

<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../../../../database/config.php";
require_once __DIR__ . "/../../../../database/identity_verification_helpers.php";

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}
if ($_SERVER["REQUEST_METHOD"] === "GET" && empty($input)) {
    $input = $_GET;
}

$sessionUser = requireIdentityUser($conn, $input);

if (!identitySchemaReady($conn)) {
    identityJsonRespond(503, false, "Identity verification is not set up. Run database/migrate_user_identity_verification.sql.");
}

$user = fetchIdentityUserById($conn, $sessionUser["id"]);
if (!$user) {
    identityJsonRespond(404, false, "User account not found.");
}

$score = syncIdentityVerificationScore($conn, $sessionUser["id"]);
$user["VerificationScore"] = $score;

identityJsonRespond(200, true, "Verification status loaded.", [
    "verification" => buildIdentityVerificationPayload($user, $sessionUser["id"]),
]);

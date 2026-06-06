<?php
session_start();
ini_set("display_errors", "0");

require_once __DIR__ . "/../../../../database/config.php";
require_once __DIR__ . "/../../../../database/identity_verification_helpers.php";

$isAdmin = isset($_SESSION["admin"]) && is_array($_SESSION["admin"]) && trim((string) ($_SESSION["admin"]["email"] ?? "")) !== "";
$isUser = isset($_SESSION["user"]) && is_array($_SESSION["user"]) && (int) ($_SESSION["user"]["id"] ?? 0) > 0;

if (!$isAdmin && !$isUser) {
    http_response_code(401);
    header("Content-Type: text/plain; charset=UTF-8");
    echo "Unauthorized";
    exit;
}

$type = trim((string) ($_GET["type"] ?? ""));
$userId = (int) ($_GET["userId"] ?? 0);

if ($userId <= 0 || !in_array($type, ["valid_id", "selfie"], true)) {
    http_response_code(400);
    header("Content-Type: text/plain; charset=UTF-8");
    echo "Invalid request";
    exit;
}

if ($isUser && !$isAdmin && (int) $_SESSION["user"]["id"] !== $userId) {
    http_response_code(403);
    header("Content-Type: text/plain; charset=UTF-8");
    echo "Forbidden";
    exit;
}

$user = fetchIdentityUserById($conn, $userId);
if (!$user) {
    http_response_code(404);
    header("Content-Type: text/plain; charset=UTF-8");
    echo "Not found";
    exit;
}

$column = $type === "valid_id" ? "ValidID" : "SelfieWithID";
$stored = trim((string) ($user[$column] ?? ""));
if ($stored === "" || strpos($stored, "/") !== false || strpos($stored, "\\") !== false) {
    http_response_code(404);
    header("Content-Type: text/plain; charset=UTF-8");
    echo "Document not found";
    exit;
}

$path = identityUserStorageDir($userId) . "/" . $stored;
if (!is_file($path)) {
    http_response_code(404);
    header("Content-Type: text/plain; charset=UTF-8");
    echo "File not found";
    exit;
}

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = $finfo ? finfo_file($finfo, $path) : "application/octet-stream";
if ($finfo) {
    finfo_close($finfo);
}

header("Content-Type: " . ($mime ?: "application/octet-stream"));
header("Content-Length: " . (string) filesize($path));
header("Cache-Control: private, max-age=3600");
readfile($path);
exit;

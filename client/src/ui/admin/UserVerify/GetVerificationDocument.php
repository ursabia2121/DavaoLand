<?php
session_start();
ini_set("display_errors", "0");

require_once __DIR__ . "/../../database/config.php";
require_once __DIR__ . "/../../database/identity_verification_helpers.php";

requireIdentityAdminSession();

$type = trim((string) ($_GET["type"] ?? ""));
$userId = (int) ($_GET["userId"] ?? 0);

if ($userId <= 0 || !in_array($type, ["valid_id", "selfie"], true)) {
    http_response_code(400);
    header("Content-Type: text/plain; charset=UTF-8");
    echo "Invalid request";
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
if ($stored === "" || str_contains($stored, "/") || str_contains($stored, "\\")) {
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

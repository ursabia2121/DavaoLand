<?php
session_start();
ob_start();
ini_set("display_errors", "0");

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

require_once __DIR__ . "/../../../database/config.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    $bufferedOutput = trim((string) ob_get_clean());
    if ($bufferedOutput !== "") {
        $extra["debugOutput"] = $bufferedOutput;
    }
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message,
    ], $extra));
    exit;
}

if (!isset($_SESSION["user"]["email"]) || trim((string) $_SESSION["user"]["email"]) === "") {
    respond(401, false, "Please log in to delete a listing.");
}

$sessionEmail = trim((string) $_SESSION["user"]["email"]);

$input = json_decode((string) file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$id = intval($input["id"] ?? 0);
$type = trim((string) ($input["type"] ?? $input["TypeClient"] ?? ""));
if ($id <= 0) {
    respond(400, false, "Invalid listing id.");
}
if (!in_array($type, ["Sale", "Rent"], true)) {
    respond(400, false, "Invalid listing type.");
}

$targetTable = $type === "Sale" ? "saleclients" : "rentclients";
$typeImagesFolder = $type === "Sale" ? "SaleClientImages" : "RentClientImages";
$uploadDirectoryAbsolute = __DIR__ . "/../../../admin/AddClients/ClientImages/{$typeImagesFolder}/";
$docRoot = dirname(__DIR__, 6);

function deleteImageFileIfExists(string $storedValue, string $uploadDirectoryAbsolute, string $docRoot): void
{
    $value = trim($storedValue);
    if ($value === "") {
        return;
    }
    $valueNormalized = str_replace("\\", "/", $value);
    if (str_contains($valueNormalized, "/")) {
        $relative = ltrim($valueNormalized, "/");
        $absolute = rtrim($docRoot, "/\\") . DIRECTORY_SEPARATOR . $relative;
    } else {
        $absolute = rtrim($uploadDirectoryAbsolute, "/\\") . DIRECTORY_SEPARATOR . $valueNormalized;
    }
    if (file_exists($absolute)) {
        @unlink($absolute);
    }
}

$lookupSql = "SELECT FeaturedImage, Gallery1, Gallery2, Gallery3, Gallery4, Gallery5, Gallery6
  FROM `{$targetTable}` WHERE id = ? AND OwnersEmail = ? AND TypeClient = ? LIMIT 1";
$stmt = $conn->prepare($lookupSql);
if (!$stmt) {
    respond(500, false, "Failed to prepare lookup.", ["error" => $conn->error]);
}
$stmt->bind_param("iss", $id, $sessionEmail, $type);
if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to load listing.", ["error" => $err]);
}
$res = $stmt->get_result();
$row = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$row) {
    respond(404, false, "Listing not found or you do not have access.");
}

foreach (["FeaturedImage", "Gallery1", "Gallery2", "Gallery3", "Gallery4", "Gallery5", "Gallery6"] as $imgField) {
    deleteImageFileIfExists((string) ($row[$imgField] ?? ""), $uploadDirectoryAbsolute, $docRoot);
}

$delSql = "DELETE FROM `{$targetTable}` WHERE id = ? AND OwnersEmail = ? AND TypeClient = ? LIMIT 1";
$del = $conn->prepare($delSql);
if (!$del) {
    respond(500, false, "Failed to prepare delete.", ["error" => $conn->error]);
}
$del->bind_param("iss", $id, $sessionEmail, $type);
if (!$del->execute()) {
    $err = $del->error;
    $del->close();
    respond(500, false, "Failed to delete listing.", ["error" => $err]);
}
$del->close();

respond(200, true, "Listing deleted.");

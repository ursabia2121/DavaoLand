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
        "message" => "Method not allowed. Use POST."
    ]);
    exit;
}

require_once __DIR__ . "/../../database/config.php";

function respond(int $statusCode, bool $success, string $message, array $extra = []): void
{
    http_response_code($statusCode);
    $bufferedOutput = trim((string) ob_get_clean());
    if ($bufferedOutput !== "") {
        $extra["debugOutput"] = $bufferedOutput;
    }
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra));
    exit;
}

function validationError(string $field, string $message): void
{
    respond(400, false, $message, [
        "error" => $message,
        "field" => $field
    ]);
}

$type = trim((string) ($_GET["type"] ?? ""));
if (!in_array($type, ["Sale", "Rent"], true)) {
    validationError("TypeClient", "Invalid type. Expected 'Sale' or 'Rent'.");
}

$targetTable = $type === "Sale" ? "saleclients" : "rentclients";

$clientId = (int) ($_POST["id"] ?? 0);
if ($clientId <= 0) {
    validationError("id", "Valid listing id is required.");
}

$typeImagesFolder = $type === "Sale" ? "SaleClientImages" : "RentClientImages";
$uploadDirectoryAbsolute = __DIR__ . "/ClientImages/{$typeImagesFolder}/";
$docRoot = dirname(__DIR__, 5);

function deleteImageFileIfExists(string $storedValue, string $uploadDirectoryAbsolute, string $docRoot): void
{
    $value = trim($storedValue);
    if ($value === "") return;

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

// Fetch image paths first, so we can delete all related files.
$existingSql = "SELECT
    FeaturedImage,
    Gallery1, Gallery2, Gallery3, Gallery4, Gallery5, Gallery6,
    TypeClient
  FROM `{$targetTable}`
  WHERE id = ?
  LIMIT 1";

$existingStmt = $conn->prepare($existingSql);
if (!$existingStmt) {
    respond(500, false, "Failed to prepare existing image lookup.", [
        "error" => $conn->error
    ]);
}

$existingStmt->bind_param("i", $clientId);
if (!$existingStmt->execute()) {
    $dbError = $existingStmt->error;
    $existingStmt->close();
    respond(500, false, "Failed to fetch client for deletion.", [
        "error" => $dbError
    ]);
}

$existingResult = $existingStmt->get_result();
$existingRow = $existingResult ? $existingResult->fetch_assoc() : null;
$existingStmt->close();

if (!$existingRow) {
    respond(404, false, "Listing not found for this id.", [
        "id" => $clientId,
        "table" => $targetTable
    ]);
}

$dbTypeClient = trim((string) ($existingRow["TypeClient"] ?? ""));
if ($dbTypeClient !== $type) {
    respond(400, false, "Listing type does not match the selected admin tab.", [
        "id" => $clientId,
        "expectedType" => $type,
        "rowType" => $dbTypeClient
    ]);
}

// Delete related files (best effort).
deleteImageFileIfExists((string) ($existingRow["FeaturedImage"] ?? ""), $uploadDirectoryAbsolute, $docRoot);
deleteImageFileIfExists((string) ($existingRow["Gallery1"] ?? ""), $uploadDirectoryAbsolute, $docRoot);
deleteImageFileIfExists((string) ($existingRow["Gallery2"] ?? ""), $uploadDirectoryAbsolute, $docRoot);
deleteImageFileIfExists((string) ($existingRow["Gallery3"] ?? ""), $uploadDirectoryAbsolute, $docRoot);
deleteImageFileIfExists((string) ($existingRow["Gallery4"] ?? ""), $uploadDirectoryAbsolute, $docRoot);
deleteImageFileIfExists((string) ($existingRow["Gallery5"] ?? ""), $uploadDirectoryAbsolute, $docRoot);
deleteImageFileIfExists((string) ($existingRow["Gallery6"] ?? ""), $uploadDirectoryAbsolute, $docRoot);

// Delete DB record afterwards.
$deleteSql = "DELETE FROM `{$targetTable}` WHERE id = ?";
$stmt = $conn->prepare($deleteSql);
if (!$stmt) {
    respond(500, false, "Failed to prepare delete statement.", [
        "error" => $conn->error
    ]);
}

$stmt->bind_param("i", $clientId);
if (!$stmt->execute()) {
    $dbError = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to delete client.", [
        "error" => $dbError
    ]);
}

$affected = $stmt->affected_rows;
$stmt->close();

if ($affected === 0) {
    respond(404, false, "Listing not found for this id.", [
        "id" => $clientId,
        "table" => $targetTable
    ]);
}

respond(200, true, "Client deleted successfully.");


<?php
session_start();
ob_start();
ini_set("display_errors", "0");

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed. Use GET."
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

set_error_handler(function ($severity, $message, $file, $line): bool {
    respond(500, false, "PHP runtime error.", [
        "error" => $message,
        "file" => basename((string) $file),
        "line" => $line
    ]);
});

set_exception_handler(function (Throwable $exception): void {
    respond(500, false, "Unhandled server exception.", [
        "error" => $exception->getMessage()
    ]);
});

$type = trim((string) ($_GET["type"] ?? ""));
if (!in_array($type, ["Sale", "Rent"], true)) {
    respond(400, false, "Invalid type. Expected 'Sale' or 'Rent'.", [
        "receivedType" => $type
    ]);
}

$targetTable = $type === "Sale" ? "saleclients" : "rentclients";

$schemaResult = $conn->query("SHOW COLUMNS FROM `{$targetTable}` LIKE 'TypeClient'");
if (!$schemaResult) {
    respond(500, false, "Failed to verify TypeClient column.", [
        "error" => $conn->error,
        "table" => $targetTable
    ]);
}

if ($schemaResult->num_rows === 0) {
    respond(500, false, "Database schema mismatch: TypeClient column is missing.", [
        "error" => "TypeClient column not found.",
        "table" => $targetTable
    ]);
}
$schemaResult->close();

$featuredListingSchemaResult = $conn->query("SHOW COLUMNS FROM `{$targetTable}` LIKE 'FeaturedListing'");
if (!$featuredListingSchemaResult) {
    respond(500, false, "Failed to verify FeaturedListing column.", [
        "error" => $conn->error,
        "table" => $targetTable
    ]);
}
$hasFeaturedListing = $featuredListingSchemaResult->num_rows > 0;
$featuredListingSchemaResult->close();

$featuredListingSelect = $hasFeaturedListing ? "FeaturedListing" : "'' AS FeaturedListing";

$extraCols = "";
if ($type === "Sale") {
    $fs = $conn->query("SHOW COLUMNS FROM `saleclients` LIKE 'Sold'");
    if ($fs && $fs->num_rows > 0) {
        $extraCols .= ", Sold";
    }
    if ($fs) {
        $fs->close();
    }
}
$fua = $conn->query("SHOW COLUMNS FROM `{$targetTable}` LIKE 'UserAccountId'");
if ($fua && $fua->num_rows > 0) {
    $extraCols .= ", UserAccountId";
}
if ($fua) {
    $fua->close();
}

$sql = "SELECT
    id,
    OwnersFName,
    OwnersLName,
    OwnersContact,
    OwnersEmail,
    TypeClient,
    Bedroom,
    CR,
    LotSize,
    City,
    FeaturedImage,
    {$featuredListingSelect}{$extraCols},
    Gallery1,
    Gallery2,
    Gallery3,
    Gallery4,
    Gallery5,
    Gallery6,
    LastActivity,
    LotSizeUnit
  FROM `{$targetTable}`
  WHERE TypeClient = ?
  ORDER BY id DESC";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    respond(500, false, "Failed to prepare query.", [
        "error" => $conn->error,
        "sql" => $sql
    ]);
}

$stmt->bind_param("s", $type);

if (!$stmt->execute()) {
    $dbError = $stmt->error;
    $stmt->close();
    respond(500, false, "Failed to fetch clients.", [
        "error" => $dbError
    ]);
}

$result = $stmt->get_result();
$clients = [];
while ($row = $result->fetch_assoc()) {
    $clients[] = $row;
}
$stmt->close();

respond(200, true, "Clients fetched successfully.", [
    "type" => $type,
    "clients" => $clients
]);

